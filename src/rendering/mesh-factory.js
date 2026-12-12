import * as T from 'three';
export function createMeshFactory(scene,geo,mat){const o=new T.Object3D();
function meshOf(arr,material){if(!arr?.length)return null;const m=new T.InstancedMesh(geo,material,arr.length);for(let i=0;i<arr.length;i++){let [x,y,z,w,h,d,c,angle=0,pitch=0]=arr[i];o.position.set(x,y,z);o.scale.set(w,h,d);o.rotation.set(pitch,angle,0,'YXZ');o.updateMatrix();m.setMatrixAt(i,o.matrix);m.setColorAt(i,new T.Color(c))}m.computeBoundingSphere();scene.add(m);return m}
function groundOf(arr){const rows=[];for(let i=0;i<arr.length;i++){let a=arr[i],last=rows[rows.length-1];if(last&&last[0]===a[0]&&last[1]===a[1]&&last[4]===a[4]&&last[6]===a[6]&&Math.abs(last[2]+last[5]/2+.5-a[2])<.01){last[2]+=.5;last[5]++}else rows.push([...a])}return meshOf(rows,mat)}

return {meshOf,groundOf};
}
