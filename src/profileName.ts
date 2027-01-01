// Keep a public label separate from the persistent browser identifier.
export function profileName(input:unknown):string|null {
  if(typeof input!=='string')return null;
  const name=input.normalize('NFC').trim();
  if(name.length>24||/[\p{Cc}\p{Cs}\p{Bidi_Control}\u200B\uFEFF]/u.test(name))return null;
  if(name&&!/[\p{L}\p{N}\p{S}]/u.test(name))return null;
  return name;
}
