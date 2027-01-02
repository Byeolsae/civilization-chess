import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ages,bound,groupsFor,overview,project,sitesFor} from '../src/campaignAtlas';
import {civilizationEras} from '../src/civilizationFilters';
import {civilizations} from '../src/civilizations';

test('campaign overview includes each archive civilization and all visible markers exactly once',()=>{
  const roster=new Set<string>();
  for(const age of ages){
    const sites=sitesFor(age);
    assert.ok(sites.length);
    assert.equal(new Set(sites.map(s=>s.id)).size,sites.length);
    for(const s of sites){
      if(s.civ)roster.add(s.civ);
      const {x,y}=project(s,overview);
      assert.ok(x>=39&&x<=2521&&y>200&&y<1300,s.name);
      const focused=bound({zoom:4,lon:s.lon+320/(6.8*4),lat:s.lat});
      assert.equal(groupsFor(sites,focused,s)[0].sites[0],s);
    }
    const grouped=groupsFor(sites,overview).flatMap(g=>g.sites);
    assert.deepEqual(grouped.map(s=>s.id).sort(),sites.map(s=>s.id).sort());
  }
  assert.deepEqual(roster,new Set(civilizations.map(c=>c.id)));
});
test('atlas zoom limits, reset and era separation',()=>{
  assert.deepEqual(bound({lat:60,lon:150,zoom:.9}),overview);
  assert.equal(bound({...overview,zoom:25}).zoom,16);
  assert.ok(sitesFor('고대').some(s=>s.id==='greece'));
  assert.ok(sitesFor('근세·근대').some(s=>s.id==='korea'));
  assert.ok(sitesFor('현대').every(s=>!s.civ));
});

test('campaign combines early modern and modern sites without duplicate pins',()=>{
  assert.deepEqual(ages,['고대','중세','근세·근대','현대']);
  const expected=civilizations.filter(c=>civilizationEras[c.id].some(e=>e==='근세'||e==='근대'));
  assert.deepEqual(sitesFor('근세·근대').map(s=>s.id).sort(),expected.map(c=>c.id).sort());
});
