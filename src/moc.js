/* SPDX-License-Identifier: MIT */
'use strict';
(() => {
  async function moc(rig) {
    const {spec}=rig;
    const {schema,slots,length,deflate} = spec.freeRest ? OnePic.freeBasis : spec.handRest ? OnePic.handBasis : OnePic.basis;
    if (JSON.stringify(schema)!==JSON.stringify(spec)) throw Error('Rebuild rig layout');
    const packed=Uint8Array.from(atob(deflate), ch=>ch.charCodeAt(0));
    const stream=new Blob([packed]).stream().pipeThrough(new DecompressionStream('deflate'));
    const data=await new Response(stream).arrayBuffer();
    if(data.byteLength!==length)throw Error('Incomplete layout');
    const view=new DataView(data);
    for(const n of spec.tree) {
      const forms=rig.grids[n.id],fields=slots[n.id];
      if(forms.length!==fields.length)throw Error(n.id+': key count');
      for(let k=0;k<forms.length;k++){
        const points=forms[k];
        if(points.length!==2*(n.nx+1)*(n.ny+1))throw Error(n.id+': vertex count');
        for(let j=0;j<points.length;j++){
          const x=points[j];
          if(!Number.isFinite(x))throw Error(n.id+': coordinate');
          view.setFloat32(4*(fields[k]+j),n.parent?x:x/spec.size-.5,true);
        }
      }
    }
    return new Uint8Array(data);
  }
  OnePic.moc=moc;
})();
