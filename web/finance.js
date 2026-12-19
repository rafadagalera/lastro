import {compound} from "./inflation.js"

// All cash flows are in today's reais and occur at month end.
export function annuity(rate,months){
 return rate===0 ? months : Math.expm1(months*Math.log1p(rate))/rate
}
export function plan({initial,deposit,years,nominal,inflation,income,duration}){
 const real=(nominal-inflation)/(100+inflation)
 const monthly=Math.expm1(Math.log1p(real)/12)
 const payout=-annuity(monthly,-duration*12)
 const target=income*payout
 const growth=annuity(monthly,years*12)
 const required=Math.max(0,(target-initial*(1+real)**years)/growth)
 const curve=Array.from({length:years+1},(_,year)=>{
 const balance=initial*(1+real)**year+deposit*annuity(monthly,year*12)
 return {year,balance,paid:initial+deposit*12*year}
 })
 const end=curve.at(-1).balance
 return {real,target,required,curve,end,monthlyIncome:end/payout,future:end*(1+inflation/100)**years}
}

// Resample contiguous calendar blocks. Each path uses the same fixed nominal return.
export function stress(params,points,count=1000){
 const blocks=points.slice(11).map((_,i)=>compound(points.slice(i,i+12)))
 if(!blocks.length) throw new RangeError('Missing inflation history')
 let seed=433
 function draw(){
 seed=(Math.imul(seed,1664525)+1013904223)>>>0
 return blocks[Math.floor(seed/4294967296*blocks.length)]
 }
 const paths=Array(count).fill(params.initial)
 const annual=Array.from({length:params.years},(_,index)=>{
 for(let i=0;i<count;i++){
 const factor=(1+params.nominal/100)/draw()
 paths[i]=paths[i]*factor+params.deposit*annuity(Math.expm1(Math.log(factor)/12),12)
 }
 const sorted=paths.slice().sort((a,b)=>a-b)
 const q=p=>sorted[Math.floor((count-1)*p)]
 return {year:index+1,low:q(.1),median:q(.5),high:q(.9)}
 })
 return annual
}
