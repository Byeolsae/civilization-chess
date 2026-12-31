import type { Civilization } from './civilizations';
import type { DraftCivilization } from './draftRoster';
import { additionalCivilizationIntros } from './additionalCivilizationIntros';

// Original historical narration addressing the player, not quotations from Civilization or historical sources.
// Historical materials and scope: CIVILIZATION_INTRO_RESEARCH.md.
const reviewedIntros = {
  greece: {
    ko: '에게해를 바라보던 도시들은 서로 경쟁하면서도 오래도록 남을 문화를 꽃피웠습니다. 신전과 조각에 담긴 이상은 도시의 성벽을 넘어 먼 시대까지 전해졌습니다. 이제 당신은 이 다채로운 유산을 이어받았습니다. 경쟁하는 이들의 힘을 모아, 후세가 기억할 새로운 영광을 세우십시오.',
    en: 'Rival cities looked out over the Aegean. The ideals they carved in stone still speak to us across the centuries, in the pillars of their temples and the faces of their statues. Bring these rivals together, and give future generations a new reason to remember Greece.',
  },
  rome: {
    ko: '로마의 군단이 지나간 곳에는 도시를 잇는 길이 놓였습니다. 정복을 위해 만든 돌길은 상인과 여행자의 발걸음을 받아들이며 제국의 땅을 하나로 연결했습니다. 당신 앞에도 넓은 세계가 펼쳐져 있습니다. 승리로 얻은 땅을 오래 지켜낼 질서로 묶어, 로마의 다음 시대를 여십시오.',
    en: 'Where the legions marched, Rome laid roads of stone. Merchants and travelers followed, binding the cities of the empire together. The lands won in battle are yours to govern. Give them a peace as enduring as the roads beneath their feet.',
  },
  egypt: {
    ko: '메마른 대지 한가운데서 나일은 해마다 새로운 생명을 가져왔습니다. 강물이 남긴 비옥한 흙 위에서 사람들은 곡식을 기르고 왕국의 터전을 일구었습니다. 이제 그들의 미래가 당신의 손에 달려 있습니다. 강의 선물을 지키고 백성을 번영으로 이끌어, 긴 세월에도 빛을 잃지 않을 나라를 세우십시오.',
    en: 'Each year the Nile brought life to the desert. In the rich soil left by the flood, farmers sowed the grain that sustained a kingdom. The harvests of generations to come are in your hands. Guard the river’s gift and lead Egypt to lasting prosperity.',
  },
  tang: {
    ko: '장안의 거리에는 먼 나라에서 온 상인과 사절, 순례자가 모여들었습니다. 새로운 생각이 오가는 가운데 시와 그림은 한 시대의 자신감을 담아냈습니다. 당신은 이 넓은 세계와 마주한 당의 유산을 이어받았습니다. 인재에게 길을 열고 교류를 번영으로 바꾸어, 다시 한번 찬란한 시대를 이루십시오.',
    en: 'Merchants, envoys and pilgrims from distant lands filled the streets of Chang’an. New ideas passed among them, and the confidence of an age found expression in poetry and painting. Open your court to talent from near and far, and let the Tang flourish once more.',
  },
  song: {
    ko: '송의 번영은 북적이는 장터와 정교한 도자기, 문인들의 붓끝에서도 드러났습니다. 그러나 풍요로운 도시를 지키는 일은 그것을 일으키는 일만큼 어려웠습니다. 이제 당신이 이 유산의 앞날을 결정할 차례입니다. 학문과 상업의 힘을 모아, 거센 도전 속에서도 흔들리지 않을 나라를 이루십시오.',
    en: 'The wealth of the Song was on display in crowded markets, fine porcelain and the brushwork of scholars. Defending those prosperous cities proved as hard as building them. Put the ingenuity of scholars and merchants to work together, and secure their future.',
  },
  han: {
    ko: '한의 시대에 서쪽으로 뻗은 교역로는 먼 지역의 물산과 사상을 이어 주었습니다. 비단과 함께 오간 것은 새로운 세계를 향한 지식과 가능성이었습니다. 이제 당신 앞에도 아직 닿지 못한 지평이 열려 있습니다. 나라의 기반을 굳히고 먼 곳과 길을 이어, 오래도록 이어질 번영을 이끄십시오.',
    en: 'Under the Han, trade routes reached westward into distant lands. Alongside silk came knowledge of worlds once beyond the horizon. Strengthen your realm at home and extend those roads still farther. What new ties will sustain the prosperity of the Han?',
  },
  ming: {
    ko: '명의 장성은 산맥을 따라 이어졌고, 거대한 항해는 바다 너머의 세계로 향했습니다. 국경을 지키는 일과 먼 땅을 만나는 일은 이 왕조의 서로 다른 힘을 보여 주었습니다. 이제 그 유산을 당신의 선택으로 이어 가십시오. 굳건한 터전 위에서 더 넓은 세계를 향해 나아갈 때입니다.',
    en: 'The Great Wall followed the mountain ridges while Ming fleets sailed beyond the horizon. Guarding the frontier and venturing into distant waters drew on different strengths. Both are now yours to command. How far will you reach from the safety of a strong homeland?',
  },
  qing: {
    ko: '청의 황실은 서로 다른 언어와 전통을 지닌 사람들을 광대한 제국 안에서 다스렸습니다. 앞선 왕조의 제도를 받아들이면서도 자신들의 문화를 지켜 낸 통치는 끊임없는 조율을 요구했습니다. 이제 그 무게가 당신에게 주어집니다. 넓은 영토만큼 깊은 통찰로, 서로 다른 이들이 살아갈 나라를 이끄십시오.',
    en: 'The Qing court governed peoples of many tongues and traditions. It drew on the institutions of earlier dynasties while preserving customs of its own. That delicate balance is now yours to maintain. Govern with an understanding as broad as the lands entrusted to you.',
  },
  qin: {
    ko: '오랫동안 나뉘어 있던 나라들은 진의 통일 아래 하나의 질서를 마주했습니다. 문자와 도량형, 행정의 기준을 맞추려는 변화는 왕조보다 오래 남았습니다. 그러나 통일을 이루는 힘만으로 나라가 영원해지지는 않습니다. 당신은 이 거대한 시작을 이어받아, 강한 권력 위에 지속할 토대를 세울 수 있겠습니까?',
    en: 'The Qin united long-divided states. Common standards for writing, weights, measures and government outlived the dynasty itself. You inherit the power that brought the realm together. Can you give that unity roots deep enough to last?',
  },
  yuan: {
    ko: '초원에서 일어난 통치자들은 원의 시대에 광대한 도시와 땅을 다스리게 되었습니다. 육지와 바다의 교역로를 따라 물산과 기술이 오가며 새로운 문화가 자라났습니다. 이제 당신은 서로 다른 세계가 만나는 자리에 서 있습니다. 정복의 유산을 교류와 번영으로 바꾸어, 제국에 오래갈 힘을 부여하십시오.',
    en: 'Rulers from the steppe came to govern the great cities of the Yuan. Along the roads and sea lanes of their empire traveled goods, skills and new ways of living. Where these worlds meet, give the lands brought together by conquest a lasting stake in one another’s prosperity.',
  },
  wei: {
    ko: '한이 무너진 뒤, 위는 북방을 기반으로 갈라진 천하의 한 축을 차지했습니다. 경쟁하는 왕국들 사이에서 나라를 지키고 앞날을 열어 가는 일은 결코 끝나지 않았습니다. 이제 당신의 판단이 이 난세의 향방을 바꿀 것입니다. 북방의 힘을 모아, 분열 너머에 세울 새로운 질서를 준비하십시오.',
    en: 'After the fall of the Han, Wei held the north in a divided land. Rival kingdoms challenged its position at every turn. The course of this troubled age now rests on your judgment. Rally the north and decide what order will follow the years of division.',
  },
  shu: {
    ko: '천하가 셋으로 갈라진 시대, 촉은 서남쪽의 산하를 바탕으로 나라를 세웠습니다. 강한 이웃들과 마주한 왕국은 자신의 터전과 가능성을 지켜야 했습니다. 이제 당신이 그 앞길을 선택하십시오. 주어진 땅의 힘을 살리고 사람들의 뜻을 모아, 난세 속에서도 스스로의 역사를 써 내려가십시오.',
    en: 'Among the mountains and rivers of the southwest, Shu made a home in the age of the Three Kingdoms. Powerful neighbors pressed on its borders. Draw strength from the land and common purpose from its people, and secure a future of Shu’s own choosing.',
  },
  wu: {
    ko: '장강 남동쪽에 자리 잡은 오는 갈라진 천하에서 독자적인 왕국을 이루었습니다. 거대한 강은 다른 세력과 맞서는 경계이자, 나라의 앞날을 생각하게 하는 지리적 조건이었습니다. 이제 강동의 운명을 당신에게 맡깁니다. 터전의 이점을 살리고 굳건한 질서를 세워, 오래도록 이어질 왕업을 이루십시오.',
    en: 'In the divided realm, Wu carved out a kingdom southeast of the Yangtze. The great river guarded its frontier and shaped the choices of its rulers. Now the fate of Jiangdong is yours. Make the most of the river and build a kingdom that will endure.',
  },
  korea: {
    ko: '조선에서는 백성의 말을 담을 새로운 글자가 만들어졌습니다. 훈민정음에 담긴 뜻은 나라의 위대함이 권세뿐 아니라 사람들의 삶에서도 드러날 수 있음을 일깨웁니다. 이제 당신이 그 뜻을 이어 갈 차례입니다. 배움의 길을 넓히고 백성의 목소리에 귀 기울여, 후세에 남길 나라를 세우십시오.',
    en: 'In Joseon, a new script gave people a way to write the words they spoke. The vision behind the Hunminjeongeum invites you to measure a kingdom’s greatness in the lives of its people. Open the doors of learning and listen to the voices that reach you.',
  },
  goryeo: {
    ko: '고려의 장인들은 청자에 은은한 빛을 담았고, 수많은 경판에는 불교의 가르침과 깊은 염원이 새겨졌습니다. 손끝에서 이루어진 이 성취는 왕조가 지난 뒤에도 그 이름을 전하고 있습니다. 이제 당신은 무엇을 남기겠습니까? 지혜와 솜씨를 모아, 세월을 건너 기억될 고려의 다음 장을 여십시오.',
    en: 'The soft glow of celadon and the countless woodblocks carved with Buddhist teachings still carry the name of Goryeo across the centuries. What will your hands leave behind? Gather the wisdom of scholars and the skill of artisans to write the next chapter of Goryeo.',
  },
  goguryeo: {
    ko: '고구려의 사람들은 산과 바위를 이용해 성을 쌓고, 그 안에 왕도의 터전을 마련했습니다. 험준한 지형과 어우러진 도시는 나라를 지탱하는 힘이 되었습니다. 이제 당신 앞에도 굳게 지켜야 할 땅과 이끌어야 할 사람들이 있습니다. 산성의 견고함에 흔들리지 않는 판단을 더해, 새로운 역사를 세우십시오.',
    en: 'The people of Goguryeo built their fortresses into the mountain rock. Within those defenses they laid the foundations of a royal capital. You too have a land to defend and a people to lead. Let your judgment be as steady as the stone beneath their walls.',
  },
  baekje: {
    ko: '백제는 이웃 나라들과 문화를 주고받으며 자신만의 세련된 예술과 건축을 이루었습니다. 바다를 건넌 교류와 땅 위에 남은 석탑은 그 왕국이 바라보던 넓은 세계를 전합니다. 이제 당신도 그 시야를 이어받으십시오. 사람과 생각이 만나는 길을 열어, 백제의 이름을 다시 빛나게 하십시오.',
    en: 'Across the sea, Baekje exchanged ideas with its neighbors and fashioned a distinctive art and architecture. Its stone pagodas still bear witness to that wide horizon. Open new routes for people and ideas, and let Baekje’s name travel far once more.',
  },
  silla: {
    ko: '신라의 무덤에서 전해진 금관과 먼 곳의 보물들은 오랜 왕국의 찬란함을 보여 줍니다. 그 빛 뒤에는 세대를 거쳐 쌓인 솜씨와 다른 세계를 받아들인 교류가 있었습니다. 이제 당신에게 새로운 시대가 주어집니다. 물려받은 빛을 넘어, 후세가 당신의 시대를 기억할 까닭을 만들어 보십시오.',
    en: 'Golden crowns and treasures from distant lands lay in the tombs of Silla. Their splendor speaks of generations of craftsmanship and encounters with other worlds. You inherit that brilliance. What will give the people of tomorrow cause to remember your own age?',
  },
  gojoseon: {
    ko: '청동검과 오래된 유물은 이 땅에서 일찍 나라를 이루었던 고조선의 자취를 전합니다. 기록이 드문 시대에도 사람들은 삶의 터전을 가꾸며 공동체의 내일을 준비했습니다. 이제 당신이 그 먼 시작을 이어받습니다. 백성을 모으고 나라의 기반을 다져, 앞으로 펼쳐질 긴 역사의 첫 장을 쓰십시오.',
    en: 'Bronze daggers and ancient artifacts preserve traces of Gojoseon where written records are scarce. Its people made homes here and laid plans for those who would follow. Gather your people and lay the foundations of a country whose long history is just beginning.',
  },
  heian: {
    ko: '헤이안의 도읍에서는 궁정의 시와 이야기가 섬세한 감각을 꽃피웠습니다. 붓으로 남긴 세계는 권력의 주인이 달라진 뒤에도 사람들의 마음에 살아남았습니다. 이제 당신은 무엇으로 이 시대를 이끌겠습니까? 문화의 힘을 보살피고 나라의 앞날을 헤아려, 오래도록 남을 품격을 이루십시오.',
    en: 'In the Heian capital, court poets and storytellers gave exquisite form to the world around them. The world of their brush and ink survived long after power changed hands. What will endure from your reign? Give the arts room to flourish as you plan for the future.',
  },
  edo: {
    ko: '긴 전란 뒤에 자리 잡은 에도의 질서는 오랜 평화와 활발한 문화를 뒷받침했습니다. 도시의 번영 속에서 사람들은 저마다 새로운 취향과 솜씨를 펼쳤습니다. 그러나 평화를 지키는 일에도 끊임없는 선택이 따릅니다. 당신의 통치로 안정을 삶의 풍요로 바꾸어, 다음 세대가 이어 갈 시대를 만드십시오.',
    en: 'After years of war, Edo brought a long peace. In thriving cities, people found new ways to express their tastes and practice their crafts. Keeping that peace will demand choices of you every day. Make it the foundation of a richer life for generations to come.',
  },
  meiji: {
    ko: '메이지의 철길은 오래된 풍경을 가로지르며 변화의 속도를 드러냈습니다. 새로운 기술과 제도 앞에서 사람들은 자신들이 살아갈 나라의 모습을 다시 생각해야 했습니다. 이제 당신도 변화의 갈림길에 서 있습니다. 무엇을 받아들이고 무엇을 지킬지 살펴, 격변 속에서 백성이 나아갈 길을 여십시오.',
    en: 'Railways cut across familiar landscapes, tracing the pace of change in Meiji Japan. New technologies and institutions invited people to imagine their country anew. Now you face a choice. What will you adopt, and what will you preserve as you lead your people forward?',
  },
  sengoku: {
    ko: '성마다 다른 깃발이 오르고, 여러 다이묘가 일본의 주도권을 두고 다투었습니다. 성곽의 위세와 전장의 승리만으로는 끝없는 경쟁을 멈출 수 없었습니다. 이제 당신의 결단이 이 난세에 새로운 방향을 줄 것입니다. 흩어진 힘을 모으고, 싸움이 끝난 뒤에도 지켜질 질서를 세우십시오.',
    en: 'Each castle flew a different banner as rival daimyo fought for mastery of Japan. Even the strongest walls and the greatest victories could not end the struggle. Bring the divided lords together and forge an order they will honor when the fighting stops.',
  },
  kamakura: {
    ko: '가마쿠라의 시대에는 무사들이 정치의 중심으로 나아가 새로운 통치의 틀을 세웠습니다. 권력을 얻은 이들에게는 전장을 넘어 나라를 이끌 책임이 주어졌습니다. 이제 그 책임을 당신이 이어받습니다. 굳센 결의에 신중한 판단을 더해, 무사의 힘이 오래 지속할 질서가 되게 하십시오.',
    en: 'In Kamakura, warriors stepped into the center of government and shaped a new way to rule. With power came duties far beyond the battlefield. Those duties now fall to you. Temper a warrior’s resolve with the judgment to build a lasting peace.',
  },
  aztec: {
    ko: '아즈텍의 도성 테노치티틀란은 호수 가운데 솟아올랐습니다. 섬과 육지를 잇는 길, 물 위를 오가는 배들은 이 왕국의 독특한 터전을 이루었습니다. 이제 당신이 그 물길 너머의 미래를 바라볼 차례입니다. 도성을 번영으로 이끌고 다가올 도전에 대비하여, 호수 위의 나라에 새로운 역사를 남기십시오.',
    en: 'Tenochtitlan rose from the waters of a lake. Boats crossed between the causeways that joined the Aztec capital to the mainland. Look beyond those waters. Bring prosperity to the island city and prepare its people for the challenges ahead.',
  },
} satisfies Record<DraftCivilization, { ko: string; en: string }>;

export const civilizationIntros: Record<Civilization, { ko: string; en: string }> = {
  ...reviewedIntros,
  ...additionalCivilizationIntros,
};
