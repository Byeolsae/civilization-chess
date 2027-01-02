import { randomUUID } from 'node:crypto';

export interface PhotoStore {
  setPhoto?(id:string, photo:string|null, image:string|null):Promise<void>;
  getPhoto?(photo:string):Promise<string|null>;
}

// Accept only a single 96px opaque VP8 frame. No metadata, animation or external URLs.
function cleanImage(image:unknown) {
  if(typeof image!=='string'||image.length<40||image.length>11000||!/^[A-Za-z0-9+/]+={0,2}$/.test(image))return null;
  const b=Buffer.from(image,'base64');
  if(b.toString('base64')!==image || b.toString('latin1',0,4)!=='RIFF'
    || b.readUInt32LE(4)!==b.length-8 || b.toString('latin1',8,12)!=='WEBP')return null;
  let offset=12;
  // Some canvas encoders include a color profile. Drop it before storage.
  if(b.toString('latin1',12,16)==='VP8X'){
    if(b.length<38||b.readUInt32LE(16)!==10||b[20]!==32||b.toString('latin1',30,34)!=='ICCP')return null;
    const size=b.readUInt32LE(34);
    offset=38+size+size%2;
  }
  const frame=b.subarray(offset);
  if(frame.length<18||frame.toString('latin1',0,4)!=='VP8 '
    || 8+frame.readUInt32LE(4)+frame.readUInt32LE(4)%2!==frame.length
    || (frame[8]&1)!==0||frame.readUIntBE(11,3)!==0x9d012a
    || frame.readUInt16LE(14)!==96||frame.readUInt16LE(16)!==96)return null;
  const output=Buffer.concat([b.subarray(0,12),frame]);
  output.writeUInt32LE(output.length-8,4);
  return output.toString('base64');
}

export async function savePhoto(store:PhotoStore,id:string,image:unknown) {
  if(!store.setPhoto)return {status:503,photo:null};
  const clean=image===null?null:cleanImage(image);
  if(image!==null&&!clean)return {status:400,photo:null};
  const photo=image===null?null:randomUUID();
  await store.setPhoto(id,photo,clean);
  return {status:200,photo};
}

export async function readPhoto(store:PhotoStore,photo:string) {
  if(!store.getPhoto||!/^([a-f0-9]{8})(-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(photo))return null;
  const image=await store.getPhoto(photo);
  return image?Buffer.from(image,'base64'):null;
}
