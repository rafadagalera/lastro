package dev.lastro;

import com.fasterxml.jackson.databind.ObjectMapper;
import java.math.BigDecimal;
import java.net.URI;
import java.net.http.*;
import java.time.*;
import java.time.format.DateTimeFormatter;
import java.util.*;
import org.slf4j.LoggerFactory;
import org.springframework.boot.*;
import org.springframework.boot.autoconfigure.SpringBootApplication;
import org.springframework.http.ResponseEntity;
import org.springframework.jdbc.core.JdbcTemplate;
import org.springframework.scheduling.annotation.*;
import org.springframework.web.bind.annotation.*;

@SpringBootApplication
@EnableScheduling
@RestController
public class Lastro {
    public static void main(String[] args) {
        SpringApplication.run(Lastro.class, args);
    }

    record Observation(String data, BigDecimal valor) {}
    record Point(YearMonth month, BigDecimal rate) {}
    record Snapshot(Instant fetched, List<Point> points) {}

    private final JdbcTemplate db;
    private final ObjectMapper json;
    private final HttpClient client = HttpClient.newBuilder()
        .connectTimeout(Duration.ofSeconds(8)).build();

    public Lastro(JdbcTemplate db, ObjectMapper json) {
        this.db = db;
        this.json = json;
    }

    static List<Point> normalize(Observation[] rows) {
        var months = new TreeMap<YearMonth, BigDecimal>();
        for (var row : rows) {
            var date = LocalDate.parse(row.data(), DateTimeFormatter.ofPattern("dd/MM/uuuu")
                .withResolverStyle(java.time.format.ResolverStyle.STRICT));
            var month = YearMonth.from(date);
            if (date.getDayOfMonth() != 1 || row.valor().compareTo(BigDecimal.valueOf(-100)) <= 0
                    || months.put(month, row.valor()) != null)
                throw new IllegalArgumentException("Invalid observation " + month);
        }
        if (months.size() < 24 || !months.firstKey().plusMonths(months.size()-1).equals(months.lastKey()))
            throw new IllegalArgumentException("Incomplete series");
        return months.entrySet().stream().map(e -> new Point(e.getKey(), e.getValue())).toList();
    }

    @Scheduled(fixedDelayString = "${lastro.interval:PT6H}")
    void refresh() {
        try {
            int year = Year.now(ZoneId.of("America/Sao_Paulo")).getValue() - 5;
            var uri = URI.create("https://api.bcb.gov.br/dados/serie/bcdata.sgs.433/dados?formato=json&dataInicial=01/01/" + year);
            var request = HttpRequest.newBuilder(uri).timeout(Duration.ofSeconds(25)).build();
            var response = client.send(request, HttpResponse.BodyHandlers.ofString());
            if (response.statusCode() != 200) throw new IllegalStateException("HTTP " + response.statusCode());
            var points = normalize(json.readValue(response.body(), Observation[].class));
            var now = Instant.now();
            if (!points.getFirst().month().equals(YearMonth.of(year, 1))
                    || points.getLast().month().isBefore(YearMonth.now(ZoneId.of("America/Sao_Paulo")).minusMonths(2)))
                throw new IllegalArgumentException("Truncated response");
            var previous = current().getBody();
            if (previous != null && points.getLast().month().isBefore(
                    json.readValue(previous, Snapshot.class).points().getLast().month()))
                throw new IllegalArgumentException("Stale response");
            db.update("MERGE INTO snapshot KEY(id) VALUES (1, ?, ?)", now,
                json.writeValueAsString(new Snapshot(now, points)));
        } catch (InterruptedException e) {
            Thread.currentThread().interrupt();
        } catch (Exception e) {
            LoggerFactory.getLogger(Lastro.class).warn("Refresh failed, preserving previous snapshot", e);
        }
    }

    @GetMapping(value="/api/ipca", produces="application/json")
    ResponseEntity<String> current() {
        var rows = db.queryForList("SELECT payload FROM snapshot WHERE id=1", String.class);
        return rows.isEmpty() ? ResponseEntity.status(503).build() : ResponseEntity.ok(rows.getFirst());
    }
}
