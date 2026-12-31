import {simulate,type Prices} from './population'
import cfg from './phase5-scenario.json'
const {start,stride,prices,seed,disableTemple}=JSON.parse(process.argv[2]) as {start:number,stride:number,prices:Prices,seed:number,disableTemple:boolean}
for(let i=start;i<cfg.groups;i+=stride)process.stdout.write(JSON.stringify(simulate(i,prices,seed,disableTemple))+'\n')
