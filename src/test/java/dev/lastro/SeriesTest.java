package dev.lastro;

import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.format.DateTimeFormatter;
import java.util.stream.IntStream;
import org.junit.jupiter.api.Test;
import static org.junit.jupiter.api.Assertions.*;

class SeriesTest {
    Lastro.Observation[] samples = IntStream.range(0, 25)
        .mapToObj(i -> new Lastro.Observation(LocalDate.of(2025,1,1).minusMonths(i)
            .format(DateTimeFormatter.ofPattern("dd/MM/yyyy")), new BigDecimal("-0.02")))
        .toArray(Lastro.Observation[]::new);

    @Test void sortsAndPreservesDeflation() {
        var points = Lastro.normalize(samples);
        assertEquals("2023-01", points.getFirst().month().toString());
        assertEquals("-0.02", points.getFirst().rate().toString());
    }

    @Test void rejectsDuplicate() {
        samples[1] = samples[0];
        assertThrows(IllegalArgumentException.class, () -> Lastro.normalize(samples));
    }

    @Test void rejectsGap() {
        samples[1] = new Lastro.Observation("01/02/2025", BigDecimal.ONE);
        assertThrows(IllegalArgumentException.class, () -> Lastro.normalize(samples));
    }
}
