const tg=[{x:50.6,z:87,lock:2,aim:[12,-8]},{x:57.2,z:54,lock:1,s:7},{x:73,z:88,top:1,scan:8,s:6,lock:1,r:-.4},{w:1,x:45.9,z:99.5}];
const D={at:[52.5,120],yaw:0,targets:tg};
export default {
day:{...D,fov:86,pitch:-.16,legs:-.5,aimG:[.0,.0,.05,.012]},
glance:{...D,fov:72,pitch:-.82,nohud:1,glance:1,aimG:[0,0,.05,.012]},
up:{...D,fov:92,pitch:.72,aimG:[0,0,.05,.012]},
swing:{...D,fov:86,pitch:-.12,look:.3,legs:0,turn:-1,aimG:[.56,.0,.06,.01],tiltR:[-.05,.1,.4],targets:[{x:41,z:104,y:10.3,s:6,lock:2,aim:[4,-4],r:.55},{x:52.5,z:84,s:7,lock:1},tg[1]]},
dusk:{at:[161,134],yaw:0,fov:86,pitch:-.14,night:true,legs:.3,aimG:[.05,0,.03,.01],swing:-.12,targets:[{x:157,z:102,lock:2,aim:[8,-6]},{x:168,z:84,y:3.6,h:8,s:6.5,lock:1},{x:164,z:72,s:7,lock:1}]},
stickL:{...D,fov:26,cam:[-.36,-.08,.1],look:.24,pitch:-.74,nohud:1},
stickR:{...D,fov:26,cam:[.36,-.08,.1],look:-.24,pitch:-.74,nohud:1}
};
