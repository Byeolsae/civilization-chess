import type { Civilization } from './civilizations';
import type { DraftCivilization } from './draftRoster';

// Original narration. Historical scope and sources: CIVILIZATION_INTRO_RESEARCH.md.
export const additionalCivilizationIntros = {
  'mongol-empire': {
    ko: '오르혼의 초원에는 유목의 삶과 제국의 도읍 카라코룸이 함께 자리했습니다. 드넓은 땅을 오가는 사람들은 서로 다른 세계의 물산과 생각을 이곳으로 가져왔습니다. 이제 당신은 초원의 힘으로 무엇을 이루겠습니까? 먼 곳을 잇는 길에 신뢰를 더하여, 만남이 오래도록 번영을 낳게 하십시오.',
    en: 'On the Orkhon steppe, nomads made their home beside the imperial capital of Karakorum. Travelers brought goods and ideas from distant worlds. Earn their trust along the roads you command, and let these encounters enrich the steppe for generations.',
  },
  'russian-empire': {
    ko: '네바강 어귀에 세워진 상트페테르부르크는 러시아가 새로운 시대를 향해 내디딘 거대한 발걸음이었습니다. 운하와 거리, 궁전으로 이어진 도시는 제국의 포부를 돌에 새겼습니다. 이제 당신에게는 수도의 장관 너머 사람들의 삶을 살필 책임이 있습니다. 변화의 힘을 나라 곳곳에 전하여, 겉모습만큼 굳건한 내일을 세우십시오.',
    en: 'At the mouth of the Neva, Saint Petersburg announced a new age for Russia. Its canals, avenues and palaces gave the empire’s ambitions a shape in stone. Look beyond the capital and bring the promise of change to people across your realm.',
  },
  prussia: {
    ko: '포츠담의 궁전과 정원에는 프로이센 왕실이 꿈꾼 질서와 아름다움이 남아 있습니다. 상수시에서는 프리드리히 2세의 궁정과 볼테르의 사상이 만났습니다. 당신의 시대에는 어떤 생각이 나라의 힘이 되겠습니까? 권세에 배움과 성찰을 더하여, 다음 세대가 머물고 싶은 터전을 이루십시오.',
    en: 'The palaces and gardens of Potsdam reveal a royal vision of order and beauty. At Sanssouci, Voltaire brought his ideas to the court of Frederick II. What ideas will guide your Prussia? Make room for learning and reflection at the seat of power.',
  },
  inca: {
    ko: '잉카의 길은 안데스의 높은 산과 깊은 골짜기를 넘어 서로 다른 땅을 연결했습니다. 사람과 소식, 물자가 오가는 길목에는 제국을 지탱하는 시설들이 놓였습니다. 이제 이 거대한 연결망을 당신이 이어받습니다. 가장 먼 마을의 목소리까지 도읍에 닿도록 하여, 산맥을 가로지르는 길을 공동의 미래로 바꾸십시오.',
    en: 'Inca roads crossed the high passes and deep valleys of the Andes. Along them moved the people, news and supplies that held the empire together. Keep those roads open in both directions, so even the most distant village has a voice in your capital.',
  },
  maya: {
    ko: '티칼의 신전과 광장은 마야 도시들이 이루었던 정교한 세계를 보여 줍니다. 높이 솟은 건축물 주변에는 수많은 사람들이 삶의 터전을 일구었습니다. 이제 당신이 이 도시의 다음 장을 열 차례입니다. 기념비를 세우는 솜씨에 사람을 살피는 지혜를 더해, 오래 기억될 시대를 이루십시오.',
    en: 'The temples and plazas of Tikal reveal the intricate design of a Maya city. At the foot of those towering monuments, countless people built their homes. As you plan the city’s next great work, give equal thought to the lives unfolding in its shadow.',
  },
  gaul: {
    ko: '비브락테의 성벽 안에서는 장인과 상인들이 갈리아의 활기를 만들어 냈습니다. 여러 공동체가 저마다의 터전을 지키던 땅에서 이 도시는 교역과 정치의 중요한 만남터였습니다. 당신 앞에도 서로 다른 뜻을 모아야 할 시간이 다가옵니다. 성벽 안의 번영과 이웃의 신뢰를 함께 키워, 공동체가 스스로의 앞날을 선택하게 하십시오.',
    en: 'Artisans and merchants filled the streets of Bibracte. Within its walls, the communities of Gaul met to trade and debate their future. Win the trust of your neighbors as your city prospers, and give these communities a say in their own destiny.',
  },
  babylon: {
    ko: '바빌론의 성문과 궁전, 신전은 메소포타미아의 거대한 도성이 품었던 힘을 전합니다. 여러 왕조를 거치며 쌓인 도시는 통치자들의 포부보다 긴 기억을 남겼습니다. 이제 당신의 이름도 그 역사 앞에 놓입니다. 높이 세운 성벽에 걸맞은 책임으로 도시를 이끌어, 번영이 한 사람의 시대를 넘어 이어지게 하십시오.',
    en: 'Dynasty after dynasty raised gates, palaces and temples in Babylon. The city’s memory outlasted the ambitions of its kings. Now your name joins theirs. Govern with care so that Babylon’s prosperity, too, will outlive your reign.',
  },
  'dai-viet': {
    ko: '홍강 유역의 탕롱에 세워진 황성은 대월의 독자적인 왕조가 나아갈 중심이 되었습니다. 남과 북에서 전해진 문화는 이 땅에서 새로운 모습을 얻었습니다. 당신은 이 풍부한 만남의 유산을 이어받습니다. 이웃의 지혜를 받아들이면서도 스스로의 길을 지켜, 강가의 도읍에 새로운 번영을 여십시오.',
    en: 'In the Red River valley, the citadel of Thăng Long became the heart of an independent Đại Việt. Traditions from north and south took new forms here. Learn from your neighbors while charting your own course for the capital by the river.',
  },
  khmer: {
    ko: '앙코르의 신전들은 여러 세대에 걸쳐 크메르의 도읍을 빛냈습니다. 앙코르와트와 바이욘에 남은 돌과 조각에는 왕국의 믿음과 장인들의 솜씨가 함께 담겼습니다. 이제 당신에게 또 하나의 시대가 주어집니다. 돌에 남길 위업과 사람들에게 남길 삶을 함께 헤아려, 오래 지속할 나라의 토대를 세우십시오.',
    en: 'Generations of Khmer artisans carved the beliefs of a kingdom into the stone of Angkor Wat and the Bayon. A new age at Angkor is yours to shape. What will you leave in stone, and what will you leave in the lives of your people?',
  },
  siam: {
    ko: '아유타야의 높은 탑과 거대한 사원들은 시암 왕국의 옛 번영을 전합니다. 무너진 도성의 흔적에도 한 시대가 쌓아 올린 솜씨와 믿음은 남아 있습니다. 당신은 이 유산에서 어떤 미래를 시작하겠습니까? 눈부신 도읍을 이루는 일과 그것을 지켜낼 힘을 함께 길러, 다음 세대의 터전을 마련하십시오.',
    en: 'The towers and temples of Ayutthaya recall the wealth of Siam. Even in ruins, the capital bears witness to the skill and devotion of its people. As you raise a splendid city of your own, give those who follow you the means to protect it.',
  },
  majapahit: {
    ko: '자바의 트로울란에는 마자파힛 도성의 생활과 건축을 보여 주는 흔적이 남아 있습니다. 왕국의 이름은 궁정만이 아니라 그곳을 채운 사람들의 솜씨를 통해서도 전해집니다. 이제 당신이 그 터전의 앞날을 이끌 차례입니다. 도시의 재능을 모으고 번영의 기반을 다져, 자바에 오래 기억될 시대를 여십시오.',
    en: 'At Trowulan in Java, traces of streets and buildings reveal daily life in the capital of Majapahit. The skill of ordinary hands helped keep the kingdom’s name alive. Bring the talents of your city together and give Java another age to remember.',
  },
  maurya: {
    ko: '마우리아의 황제 아소카는 룸비니를 찾아 돌기둥에 방문의 흔적을 남겼습니다. 제국의 권력은 신앙의 장소와 만났고, 그 기록은 먼 세대까지 전해졌습니다. 이제 당신의 선택은 무엇으로 기억되겠습니까? 넓은 나라를 다스리는 힘에 깊은 성찰을 더해, 사람들의 마음에도 남을 유산을 이루십시오.',
    en: 'At Lumbini, the Mauryan emperor Ashoka recorded his visit on a stone pillar. There, imperial power met a place of faith, and the inscription endured. How will your choices be remembered? Govern with the wisdom to leave a mark on human hearts.',
  },
  chola: {
    ko: '촐라의 왕들은 남인도에 거대한 사원을 세웠고, 장인들은 돌과 청동에 섬세한 생명을 불어넣었습니다. 탄자부르의 신전처럼 오래 남은 건축은 왕조의 힘과 예술의 깊이를 함께 보여 줍니다. 이제 그 창조의 힘을 당신이 이어 가십시오. 사람들의 재능이 모일 터전을 마련하여, 당신의 시대에도 새로운 걸작이 태어나게 하십시오.',
    en: 'The Chola kings raised great temples across southern India. At Thanjavur, as in the stone and bronze of their artisans, royal ambition met an extraordinary gift for bringing forms to life. Gather the finest talents of your age and give them the freedom to create.',
  },
  mughal: {
    ko: '아그라의 흰 대리석에는 무굴 황제 샤 자한이 남긴 기억이 새겨져 있습니다. 타지마할은 한 사람을 기리는 건축이 수많은 세대의 마음에 닿을 수 있음을 보여 줍니다. 이제 당신은 어떤 뜻을 이 땅에 남기겠습니까? 뛰어난 솜씨를 보살피고 통치의 무게를 헤아려, 아름다움과 삶이 함께 번성하는 시대를 여십시오.',
    en: 'In the white marble of Agra, Shah Jahan gave memory a lasting form. The Taj Mahal was built in honor of one person, yet it has touched generations. What will your reign leave behind? Nurture the hands that create such beauty and the lives that sustain it.',
  },
  'nepal-kingdom': {
    ko: '고르카에서 일어난 샤 왕조는 카트만두 계곡의 여러 왕국을 통합하며 네팔 왕국의 새 장을 열었습니다. 하나의 왕관 아래 모인 땅에는 저마다 깊은 전통을 지닌 사람들이 살고 있었습니다. 이제 당신은 통합 이후의 삶을 책임져야 합니다. 서로 다른 터전과 목소리를 존중하며, 산들 사이에 오래 이어질 신뢰를 세우십시오.',
    en: 'From Gorkha, the Shah dynasty united the kingdoms of the Kathmandu Valley. Under one crown lived peoples with deep traditions of their own. Your task begins where unification ends. Listen to the many voices of the mountains and earn their trust.',
  },
  'ancient-persia': {
    ko: '페르세폴리스의 거대한 기단 위에서 아케메네스 왕조는 제국의 위엄을 건축으로 드러냈습니다. 메소포타미아의 전통을 받아들인 궁전은 서로 다른 문화가 만나는 무대가 되었습니다. 당신도 이 넓은 시야를 이어받으십시오. 여러 땅의 솜씨와 지혜가 함께 설 자리를 마련하여, 권위에 걸맞은 풍요를 이루십시오.',
    en: 'High on the terrace of Persepolis, the Achaemenids gave their empire a monumental presence. In their palaces, traditions from Mesopotamia met the arts of other lands. Welcome that wealth of knowledge to your court and let prosperity match the grandeur of Persia.',
  },
  sumer: {
    ko: '남부 메소포타미아의 물과 땅 사이에서 우루크와 우르 같은 수메르 도시들이 자라났습니다. 강의 삼각주에 모여든 사람들은 함께 살아갈 새로운 터전을 만들어 냈습니다. 이제 당신 앞에는 도시의 내일을 세울 가능성이 펼쳐집니다. 물길과 삶을 세심하게 돌보아, 사람들이 모이는 곳이 오래 머물 수 있는 고향이 되게 하십시오.',
    en: 'Between land and water in southern Mesopotamia, the Sumerian cities of Uruk and Ur took shape. People gathered in the delta to build a new life together. Tend the waterways and the communities along them, and make your city a home where people will stay.',
  },
  assyria: {
    ko: '티그리스강의 아슈르는 아시리아의 도읍이자 신앙과 교역의 중심이었습니다. 농경의 터전과 먼 곳을 잇는 거래는 이 도시의 힘을 뒷받침했습니다. 이제 당신에게 도읍의 운명이 맡겨집니다. 바깥으로 뻗는 권세와 안에서 자라는 삶을 함께 살펴, 제국이 의지할 굳건한 중심을 세우십시오.',
    en: 'On the Tigris, Ashur was a capital, a sanctuary and a meeting place for merchants. Nearby fields and distant trade sustained the city. As your reach extends beyond its walls, keep the heart of Assyria strong by caring for the lives within them.',
  },
  abbasid: {
    ko: '티그리스강을 따라 펼쳐진 사마라는 아바스 제국의 웅대한 도읍이었습니다. 이곳에서 발전한 건축과 장식은 먼 지역으로 전해지며 새로운 예술의 길을 열었습니다. 당신 앞에도 도시의 재능을 세계와 연결할 기회가 놓여 있습니다. 창조하는 이들의 힘을 모아, 도읍의 영향력이 오래도록 빛나게 하십시오.',
    en: 'Along the Tigris stretched Samarra, the splendid Abbasid capital. Its architecture and ornament inspired artists far beyond the city. Bring your own creators together and give their work the chance to travel farther than the borders of your realm.',
  },
  ottoman: {
    ko: '보스포루스의 이스탄불에는 오스만 시대의 거대한 돔이 오래된 도시의 풍경과 나란히 솟았습니다. 발칸과 아나톨리아, 서로 다른 바다를 잇는 위치는 도읍에 넓은 세계를 가져왔습니다. 이제 당신은 이 만남의 중심을 다스립니다. 물려받은 유산과 새로 펼칠 뜻을 조화시켜, 여러 삶이 함께 이어질 도시를 이루십시오.',
    en: 'Ottoman domes rose above the ancient skyline of Istanbul. On the Bosporus, routes from the Balkans and Anatolia met the traffic of two seas. You govern this crossroads. Honor what you have inherited as you make room for the many lives of a changing city.',
  },
  macedon: {
    ko: '아이가이의 궁전과 왕릉은 마케도니아 왕국이 힘을 키워 가던 시대를 전합니다. 필리포스와 알렉산드로스의 시대를 지나며 그 지평은 헬레니즘 세계로 넓어졌습니다. 이제 당신은 그 거대한 변화의 문턱에 서 있습니다. 멀리 나아갈 결단과 만난 세계를 이해할 지혜를 함께 갖추십시오.',
    en: 'The palace and royal tombs of Aigai recall the rise of Macedon. In the age of Philip and Alexander, its horizons widened into the Hellenistic world. As you stand on the threshold of change, match the courage to venture far with the wisdom to understand the people you meet.',
  },
  venice: {
    ko: '작은 섬들 위에 자리 잡은 베네치아는 바다를 향해 힘을 키웠습니다. 물길 곁에 쌓인 건축과 예술은 해양 도시가 이룬 번영을 오래도록 전합니다. 이제 당신의 시선은 석호 너머를 향합니다. 바깥으로 열린 길과 도시 안의 솜씨를 함께 키워, 물 위의 공동체에 새로운 전성기를 가져오십시오.',
    en: 'From a handful of islands, Venice turned to the sea. Art and architecture along its canals still tell of the wealth that came home by water. Look beyond the lagoon, and let the skill of your city’s artisans travel as far as its ships.',
  },
  byzantium: {
    ko: '콘스탄티노폴리스의 하기아 소피아는 비잔티움이 남긴 신앙과 건축의 깊이를 보여 줍니다. 보스포루스의 도읍은 여러 지역과 바다가 만나는 길목에 서 있었습니다. 이제 그 오래된 중심을 당신이 이어받습니다. 축적된 지혜를 다가올 변화에 맞게 펼쳐, 도시의 빛이 다음 시대에도 이어지게 하십시오.',
    en: 'In Constantinople, Hagia Sophia gave monumental form to Byzantine faith and ingenuity. The capital on the Bosporus stood where lands and seas converged. Draw on the wisdom gathered here to meet the changes ahead and keep the city’s light burning.',
  },
  carthage: {
    ko: '튀니스만에 자리 잡은 카르타고는 지중해를 무대로 거대한 교역의 힘을 길렀습니다. 먼 항구와 이어진 도시는 바다를 향한 시야로 번영을 이루었습니다. 당신에게는 그 풍요를 지켜낼 새로운 선택이 기다립니다. 교역의 길을 단단히 잇고 위기 앞에서 지혜를 모아, 도시에 오래갈 미래를 선사하십시오.',
    en: 'From the Gulf of Tunis, Carthage built a trading network across the Mediterranean. The city prospered through ties to distant ports. Strengthen those ties and seek wise counsel in times of danger, so the wealth of Carthage will endure.',
  },
  phoenicia: {
    ko: '티레를 비롯한 페니키아의 도시들은 바다 건너 새로운 거점과 인연을 맺었습니다. 항구에서 시작된 길은 지중해 곳곳으로 이어지며 도시의 가능성을 넓혔습니다. 이제 당신도 수평선 너머의 만남을 준비하십시오. 돌아오는 배에 물산뿐 아니라 신뢰가 실리도록 하여, 작은 항구의 힘을 먼 세계에 전하십시오.',
    en: 'From Tyre and the other Phoenician cities, sailors made new connections across the Mediterranean. Each harbor opened a route to another shore. Send your ships beyond the horizon and see that they return with the trust of their trading partners as well as a full hold.',
  },
  celts: {
    ko: '켈트 예술의 굽이치는 선과 정교한 금속 장식에는 여러 공동체의 솜씨가 담겨 있습니다. 서로 다른 땅에서 이어진 전통은 하나의 왕관으로 묶을 수 없는 풍부한 유산을 남겼습니다. 당신은 이 다양함에서 어떤 힘을 길러내겠습니까? 각자의 자부심을 존중하며 뜻을 모아, 후세에 전할 새로운 이야기를 이루십시오.',
    en: 'The sweeping curves of Celtic metalwork preserve the skill of many communities. Their traditions flourished across lands too diverse for any single crown to represent. Honor the pride of each people. What story will they choose to tell together under your guidance?',
  },
  huns: {
    ko: '아틸라의 시대에 훈족은 로마 세계가 외면할 수 없는 세력으로 떠올랐습니다. 여러 집단을 모은 권력은 전쟁과 협상으로 유럽의 질서를 흔들었습니다. 이제 당신에게는 승리 이후까지 내다볼 판단이 필요합니다. 모인 힘이 흩어지지 않을 기반을 마련하여, 격변 속에서 이어갈 미래를 찾으십시오.',
    en: 'Under Attila, the Huns became a power Rome could not ignore. Peoples drawn together by his rule reshaped Europe through war and negotiation. Look beyond your next victory. What will hold your people together when the fighting ends?',
  },
  scythia: {
    ko: '초원을 누빈 스키타이 사람들에게 말은 삶을 함께하는 중요한 존재였습니다. 금속에 새긴 동물의 형상에는 그들이 바라본 세계와 뛰어난 솜씨가 남아 있습니다. 이제 당신은 넓은 땅에서 공동체가 나아갈 길을 찾습니다. 이동의 힘과 전통의 깊이를 함께 살려, 변화하는 지평에서도 이어질 터전을 지키십시오.',
    en: 'Horses shared the lives of the Scythians on the open steppe. The animals they wrought in metal reveal how closely they observed their world. As the horizon shifts before you, draw on the freedom to move and the strength of old traditions to keep your people together.',
  },
  aksum: {
    ko: '악숨의 거대한 석비와 왕릉은 아프리카 북동부에서 번성한 왕국의 위엄을 전합니다. 정치의 중심이 달라진 뒤에도 이 도시는 오랫동안 왕권의 기억을 간직했습니다. 당신은 그 깊은 유산 앞에 서 있습니다. 돌기둥의 높이에 걸맞은 포부로 사람들을 이끌되, 나라의 힘이 삶 속에서도 드러나게 하십시오.',
    en: 'The towering stelae and royal tombs of Aksum recall a flourishing kingdom in northeast Africa. Long after power moved elsewhere, the city kept the memory of its kings. Let your ambitions rise as high as those stones, and let your people feel the kingdom’s strength in their daily lives.',
  },
  'ethiopian-empire': {
    ko: '곤다르의 성벽 안에는 에티오피아 황제들의 궁전과 교회가 모여들었습니다. 여러 지역에서 전해진 건축의 영향은 이곳에서 독특한 모습을 이루었습니다. 이제 당신의 시대에도 전통과 새로운 만남이 함께 찾아옵니다. 받아들일 지혜와 지켜낼 터전을 헤아려, 다음 세대가 의지할 중심을 세우십시오.',
    en: 'Within the walls of Gondar, Ethiopia’s emperors built palaces and churches. Builders drew on traditions from many regions to create a style of their own. Decide what to welcome and what to preserve as you give the next generation a place to call its own.',
  },
  mali: {
    ko: '사하라를 건너는 교역로에는 말리의 금이 실렸고, 만사 무사의 순례는 그 부를 먼 곳에 알렸습니다. 사막 너머로 이어진 관계는 제국의 이름을 넓은 세계에 전했습니다. 이제 당신은 그 풍요의 쓰임을 결정해야 합니다. 부가 지나가는 길마다 사람들의 삶도 풍성해지도록, 다음 시대의 번영을 설계하십시오.',
    en: 'Caravans carried Mali’s gold across the Sahara. The pilgrimage of Mansa Musa spread word of that wealth far beyond the desert. Its use now rests with you. Let prosperity take root in every community along the routes your gold travels.',
  },
  songhai: {
    ko: '가오의 흙으로 쌓은 기념물은 송가이 제국의 힘과 사헬 장인들의 지혜를 전합니다. 소금과 금이 오가는 사하라 교역은 그 번영을 뒷받침했습니다. 이제 당신은 먼 길의 물산과 도읍의 삶을 함께 책임집니다. 길목의 이익을 튼튼한 나라의 기반으로 바꾸어, 다음 세대에도 풍요가 이어지게 하십시오.',
    en: 'The earthen monuments of Gao speak of Songhai’s power and the ingenuity of Sahelian builders. Salt and gold crossed the Sahara to sustain that prosperity. Invest the wealth of those routes in the life of your capital and the future of your people.',
  },
  morocco: {
    ko: '모로코의 페스에는 학교와 시장의 숙소, 모스크와 분수가 함께 도시의 결을 이루었습니다. 마린 왕조 시대의 번영은 배움과 생활이 어우러진 공간에 흔적을 남겼습니다. 당신은 그 풍부한 도시의 유산을 이어받습니다. 배우는 이와 일하는 이가 함께 힘을 펼치도록, 새로운 시대의 문을 여십시오.',
    en: 'Schools, merchants’ inns, mosques and fountains shaped the streets of Fez. In the prosperous days of the Marinids, learning and daily work shared the same neighborhoods. Open a new age for Morocco by giving scholars and artisans alike the means to thrive.',
  },
  kongo: {
    ko: '고원 위의 음반자콩고에는 왕의 거처와 재판의 자리, 공동체의 신성한 장소가 모여 있었습니다. 바깥 세계와의 만남은 콩고 왕국의 도읍에 깊은 변화를 가져왔습니다. 이제 당신은 변화 속에서 무엇을 이어갈지 선택해야 합니다. 오랜 질서와 새 가능성을 살피며, 사람들이 스스로의 뿌리를 지킬 미래를 여십시오.',
    en: 'On the plateau of Mbanza Kongo, royal residences stood near courts of justice and sacred places. Encounters with the wider world transformed the capital. As you weigh new possibilities against old customs, protect your people’s freedom to hold on to their roots.',
  },
  buganda: {
    ko: '부간다의 카수비에는 나무와 갈대, 짚으로 이룬 왕실 건축의 깊은 솜씨가 남아 있습니다. 그곳은 통치자의 기억과 공동체의 믿음이 이어지는 장소이기도 합니다. 당신에게 주어진 유산은 건물의 모습보다 넓습니다. 사람들을 묶는 전통을 돌보며, 다음 세대가 자신들의 이야기를 이어갈 터전을 지키십시오.',
    en: 'At Kasubi, builders fashioned royal architecture from wood, reeds and thatch. Here the memory of Buganda’s rulers lives on in the faith of the community. Tend the traditions that bind your people together, so their children can carry the story forward.',
  },
  kush: {
    ko: '메로에의 피라미드와 신전은 쿠시 왕국이 남긴 독자적인 세계를 보여 줍니다. 나일과 아프리카 내륙을 잇는 땅에서 서로 다른 예술과 믿음이 만났습니다. 이제 당신은 그 만남에서 새로운 힘을 길러낼 차례입니다. 물과 삶의 터전을 보살피며, 강 너머에도 전해질 왕국의 다음 장을 여십시오.',
    en: 'The pyramids and temples of Meroë reveal the distinctive art of Kush. Between the Nile and the African interior, many beliefs and traditions met. Draw strength from those encounters, care for the waters that sustain your people and carry the name of Kush beyond the river.',
  },
  normans: {
    ko: '시칠리아의 노르만 왕국에서는 서유럽과 이슬람, 비잔티움의 건축 전통이 만났습니다. 팔레르모의 궁전과 성당은 서로 다른 장인들의 솜씨가 이룬 새로운 아름다움을 전합니다. 이제 당신도 차이를 나라의 힘으로 바꿀 수 있습니다. 함께 만들어 낼 가능성을 알아보고, 여러 전통이 빛을 더하는 시대를 여십시오.',
    en: 'In Norman Sicily, builders brought together traditions from western Europe, the Islamic world and Byzantium. The palaces and churches of Palermo bear the mark of many hands. Give craftsmen of different backgrounds the chance to create something together again.',
  },
  'british-empire': {
    ko: '카리브해의 브림스톤힐 요새는 대영제국이 바다 건너 펼친 힘을 보여 줍니다. 그 돌벽에는 설계자의 기술뿐 아니라 강제로 동원된 아프리카인들의 노동도 새겨져 있습니다. 당신은 이 무거운 유산 앞에서 어떤 길을 택하겠습니까? 먼 곳에 미치는 힘만큼 깊은 책임으로, 사람들의 존엄을 지키는 미래를 이루십시오.',
    en: 'Brimstone Hill Fortress in the Caribbean shows how far British power reached. Its walls bear witness both to the skill of its designers and to the forced labor of Africans who built them. How will you face that inheritance? Protect the dignity of every person your power touches.',
  },
  'french-empire': {
    ko: '나폴레옹 시대의 프랑스는 법을 하나로 정리하며 사회를 새롭게 조직하려 했습니다. 민법전에 담긴 질서는 제국의 부침을 넘어 긴 영향을 남겼습니다. 이제 당신은 제도에 어떤 삶을 담을지 결정해야 합니다. 명령의 힘에 신중한 판단을 더해, 사람들이 믿고 살아갈 나라의 토대를 마련하십시오.',
    en: 'Under Napoleon, France sought to reshape society through a common body of law. The Civil Code continued to influence lives long after the empire fell. As you frame the laws of your own age, consider the people who must live by them and earn their trust.',
  },
  'spanish-empire': {
    ko: '세비야에는 스페인 제국과 아메리카를 잇던 항로의 기록이 모여 있습니다. 바다를 건넌 교역과 정복은 서로 다른 대륙의 삶을 깊이 바꾸었습니다. 이제 당신 앞에는 넓은 세계와 그만큼 무거운 책임이 놓입니다. 먼 땅의 사람들까지 헤아리는 판단으로, 만남 이후에 이어질 미래를 선택하십시오.',
    en: 'Seville preserves the records of voyages linking the Spanish Empire to the Americas. Trade and conquest across the Atlantic transformed lives on both shores. The reach of your decisions brings equal responsibility. Consider the people on distant shores as you choose the course ahead.',
  },
  'portugal-kingdom': {
    ko: '리스본의 벨렝에 남은 건축은 포르투갈 왕국이 바다로 시야를 넓히던 시대를 전합니다. 먼 항로는 새로운 연결을 만들었지만, 그 만남에는 지배와 강제의 역사도 따랐습니다. 이제 당신은 수평선 너머로 무엇을 가져가겠습니까? 항해의 용기에 책임을 더하여, 오가는 길이 서로의 삶을 풍요롭게 하십시오.',
    en: 'The monuments of Belém in Lisbon recall the age when Portugal looked to the open sea. The routes its sailors charted brought distant peoples together, but also brought domination and coercion. What will your ships carry beyond the horizon? Make every voyage serve the communities at both ends.',
  },
  'dutch-republic': {
    ko: '네덜란드 공화국 시대의 암스테르담은 물길을 정비하며 도시의 경계를 넓혔습니다. 운하와 거리, 집들이 함께 짜인 계획은 항구 도시의 새로운 모습을 만들었습니다. 이제 당신에게도 물과 땅 사이의 가능성이 열립니다. 정교한 계획에 사람을 위한 비전을 더해, 번영을 오래 담아낼 도시를 이루십시오.',
    en: 'Under the Dutch Republic, Amsterdam grew by reshaping its waterways. Canals, streets and houses formed a new kind of port city. As you plan the next stretch of waterfront, imagine the lives it must sustain for generations.',
  },
  'poland-kingdom': {
    ko: '크라쿠프의 광장과 바벨 언덕은 폴란드 왕국의 도읍이 품었던 활기를 전합니다. 왕실의 터전과 도시의 삶은 비스와강 곁에서 오랜 역사를 함께 쌓았습니다. 이제 당신은 이 중심을 다음 시대로 이끌어야 합니다. 왕관의 무게와 거리의 목소리를 함께 헤아려, 나라가 의지할 굳건한 터전을 이루십시오.',
    en: 'From the market square of Kraków to Wawel Hill, the life of a royal capital unfolded beside the Vistula. Court and city grew together along its banks. As you take up the crown, listen to the voices in the streets and give Poland a center it can rely on.',
  },
  'hungary-kingdom': {
    ko: '다뉴브강을 내려다보는 부다의 성에는 헝가리 왕국의 오랜 기억이 남아 있습니다. 강가에 쌓인 건축은 여러 시대가 이 터전에 남긴 변화를 보여 줍니다. 이제 당신도 그 역사 위에 새로운 장을 써야 합니다. 물려받은 중심을 굳건히 지키면서, 다가올 시대를 받아들일 지혜를 기르십시오.',
    en: 'Above the Danube, Buda Castle holds centuries of Hungarian memory. Each age has left its mark on the buildings by the river. Now it is your turn. Keep the heart of the kingdom secure while making room for the age to come.',
  },
  'holy-roman-empire': {
    ko: '레겐스부르크에는 교역의 활기와 제국의 회의가 함께 모였습니다. 신성 로마 제국의 질서는 여러 권력과 도시가 관계를 맺고 뜻을 조율하는 가운데 이어졌습니다. 당신에게 필요한 것은 홀로 내리는 명령 이상의 지혜입니다. 서로 다른 이해를 연결하여, 함께 지켜낼 질서를 세우십시오.',
    en: 'In Regensburg, merchants gathered to trade and the Imperial Diet met to deliberate. The Holy Roman Empire endured through agreements among cities and competing powers. Your authority will be tested at the negotiating table. Find common ground that all will defend.',
  },
  austria: {
    ko: '빈의 궁전과 거리에는 오스트리아가 지나온 제국 시대의 흔적이 남아 있습니다. 오랫동안 음악의 중심이었던 도시는 정치의 변화 속에서도 풍부한 문화적 유산을 전했습니다. 당신은 이 기억을 새로운 시대에 어떻게 이어가겠습니까? 물려받은 품격에 열린 마음을 더해, 사람들의 재능이 함께 울려 퍼질 터전을 만드십시오.',
    en: 'Vienna’s streets and palaces recall Austria’s imperial past. Through changes of government, music kept the city at the heart of cultural life. What will your Vienna sound like? Welcome new voices and give them a place to be heard together.',
  },
  'georgia-kingdom': {
    ko: '겔라티 수도원에는 중세 조지아 왕국의 번영과 배움의 깊이가 남아 있습니다. 다비트와 타마르의 시대에 자라난 문화는 건축과 예술 속에서 긴 생명을 얻었습니다. 이제 당신도 다음 전성기의 문을 열 수 있습니다. 나라를 지키는 힘과 지혜를 기르는 터전을 함께 보살피십시오.',
    en: 'Gelati Monastery bears witness to the wealth and learning of medieval Georgia. The culture that flourished under David and Tamar lives on in art and architecture. Guard the kingdom and nurture its places of learning, and a new golden age may be yours.',
  },
  'bulgarian-empire': {
    ko: '마다라의 절벽에 새겨진 기마상은 초기 불가리아 왕국의 기억을 품고 있습니다. 높은 바위에 남은 형상과 기록은 나라가 자신의 시대를 세워 가던 모습을 전합니다. 이제 당신의 결단이 그 뒤를 이을 것입니다. 눈앞의 위세를 넘어, 오래 기억될 통치의 기반을 다지십시오.',
    en: 'High on the cliffs of Madara, a horseman carved in rock recalls Bulgaria’s early rulers. Inscriptions beside the rider tell of a kingdom taking shape. Your decisions will carry that story forward. Give your rule a foundation worthy of such a lasting record.',
  },
  vikings: {
    ko: '비르카의 교역터와 호브고르덴의 유적은 바이킹 시대에 먼 지역을 잇던 관계를 보여 줍니다. 북방의 사람들은 항로를 따라 물산과 생각이 오가는 세계에 참여했습니다. 이제 당신 앞에도 새로운 길이 열립니다. 낯선 곳을 향한 담대함에 돌아올 고향을 돌보는 지혜를 더하십시오.',
    en: 'The trading center of Birka and the remains at Hovgården recall the far reaches of Viking voyages. Goods and ideas traveled those northern sea lanes together. New routes lie before you. Venture boldly and care for the home your sailors will return to.',
  },
  'sweden-kingdom': {
    ko: '발트해의 카를스크로나에는 스웨덴 왕국의 해군을 위한 도시가 계획적으로 세워졌습니다. 항구와 조선 시설, 도시의 구조는 바다를 무대로 한 국가의 포부를 드러냈습니다. 이제 당신은 그 힘을 어디로 이끌겠습니까? 단단한 준비와 먼 앞날을 살피는 판단으로, 해안의 터전을 지켜낼 미래를 만드십시오.',
    en: 'On the Baltic coast, Sweden planned an entire city for its navy. The harbor, shipyards and streets of Karlskrona gave shape to a kingdom’s maritime ambitions. Where will you steer that power? Prepare today for the distant challenges your coast may face.',
  },
  'scotland-kingdom': {
    ko: '중세의 성이 내려다보는 에든버러는 스코틀랜드 왕국의 도읍으로 자리 잡았습니다. 성 아래에 이어진 구시가의 길에는 여러 세대의 삶이 겹쳐졌습니다. 이제 당신은 그 터전을 새로운 시대로 이끕니다. 높은 성벽의 힘과 거리에서 자라는 활기를 함께 살려, 오래도록 이어질 나라의 중심을 세우십시오.',
    en: 'Beneath its medieval castle, Edinburgh grew into the capital of Scotland. Generations made their lives along the winding streets of the Old Town. Lead the city into a new age, drawing strength from its ramparts and from the bustle of the streets below.',
  },
  'iceland-commonwealth': {
    ko: '싱벨리르의 열린 땅에서 알팅은 법을 세우고 분쟁을 조정했습니다. 아이슬란드 자유국의 공동체는 함께 모여 질서를 이어갈 방법을 찾았습니다. 이제 당신의 판단도 여러 목소리 사이에서 시험받을 것입니다. 합의의 무게를 존중하며, 약속이 먼 계절 뒤에도 지켜질 미래를 이루십시오.',
    en: 'In the open air at Þingvellir, the Alþing made laws and settled disputes. The people of the Icelandic Commonwealth gathered to decide how they would live together. Now you must weigh many voices. Make agreements that will hold through the seasons ahead.',
  },
  'brazil-empire': {
    ko: '브라질 제국은 오랫동안 노예제의 모순을 안고 있었고, 그 폐지는 제국 말기에 이르러서야 법으로 선언되었습니다. 나라의 규모와 궁정의 위엄만으로 사람들의 자유를 보장할 수는 없었습니다. 당신 앞에는 더 깊은 변화의 과제가 놓여 있습니다. 누구의 삶도 번영의 그늘에 남지 않도록, 새로운 시대의 토대를 세우십시오.',
    en: 'Slavery endured in Brazil until the closing years of the empire, when abolition finally became law. Neither the size of the realm nor the splendor of the court guaranteed freedom. You face the task of deeper change. Build a future in which everyone shares in the country’s prosperity.',
  },
  'gran-colombia': {
    ko: '독립의 격변 속에서 그란 콜롬비아는 남아메리카 북부의 여러 지역을 하나의 공화국으로 묶으려 했습니다. 공동의 나라를 세우려는 뜻은 지역마다 다른 이해와 마주해야 했습니다. 이제 당신에게는 독립 이후를 이어갈 지혜가 필요합니다. 함께 얻은 가능성이 오래갈 신뢰가 되도록, 서로의 목소리가 닿는 길을 여십시오.',
    en: 'Amid the upheaval of independence, Gran Colombia sought to unite northern South America in one republic. The regions that shared that ambition had interests of their own. Give each a voice in the new country and turn the promise of independence into lasting trust.',
  },
  iroquois: {
    ko: '하우데노쇼니의 여러 민족은 평화롭게 뜻을 모으기 위해 연맹을 이루었습니다. 각자의 정체성을 지키면서도 함께 논의하는 전통은 공동체를 잇는 힘이 되었습니다. 이제 당신도 그 협의의 자리에 섭니다. 목소리를 듣고 약속을 지키며, 다음 세대까지 이어질 평화의 기반을 돌보십시오.',
    en: 'The nations of the Haudenosaunee formed a confederacy to reach decisions in peace. Each kept its identity while taking part in a common council. Now you have a place in those deliberations. Listen well and keep your promises, so peace will last for generations.',
  },
  shoshone: {
    ko: '쇼쇼니의 여러 공동체는 저마다의 고향에 대한 깊은 지식을 이어 왔습니다. 팀비샤 쇼쇼니에게 죽음의 계곡이라 불리는 땅도 생명이 깃든 삶의 터전입니다. 당신에게 맡겨진 것은 지도 위의 빈 공간이 아닙니다. 그 땅을 아는 사람들의 지혜를 존중하여, 다음 세대가 고향과 함께 살아갈 길을 지키십시오.',
    en: 'Shoshone communities have passed down a deep knowledge of their homelands. To the Timbisha Shoshone, even the place called Death Valley is a home full of life. Listen to those who know this land and protect the ties that will sustain future generations here.',
  },
  mississippian: {
    ko: '카호키아의 거대한 흙 둔덕과 광장은 미시시피 문화의 도시가 이룬 규모를 보여 줍니다. 수많은 사람들이 함께 움직여 만든 공간에는 공동체의 힘이 담겼습니다. 이제 당신은 그 힘을 어떤 미래로 이끌겠습니까? 높은 기념물 곁의 일상도 풍요롭게 하여, 사람들이 함께 살아갈 도시를 이루십시오.',
    en: 'The immense earthen mounds and plazas of Cahokia reveal the scale of a Mississippian city. They took shape through the shared labor of many hands. Where will you direct that strength? Make everyday life flourish in the streets beside the monuments.',
  },
  mapuche: {
    ko: '마푸체의 삶은 친족으로 이어진 공동체인 로프를 중심으로 뿌리를 내렸습니다. 사람들을 묶는 관계는 각자의 터전을 지키며 함께 살아갈 힘이 되었습니다. 이제 당신도 그 관계 속에서 앞날을 열어야 합니다. 공동체의 뜻과 땅에 대한 책임을 헤아려, 다음 세대가 자신의 삶을 이어갈 길을 지키십시오.',
    en: 'Mapuche life took root in the lof, a community bound by kinship. These ties helped people live together and care for their homelands. Your choices now touch those bonds. Honor the will of the community and its duties to the land, so future generations can choose their own way of life.',
  },
  'hawaii-polynesia': {
    ko: '호놀룰루의 이올라니 궁전은 하와이 왕국의 독자적인 역사를 전합니다. 칼라카우아와 릴리우오칼라니의 시대가 남긴 기억은 태평양 한가운데서 스스로의 길을 지키려던 나라를 떠올리게 합니다. 이제 당신에게 그 미래를 상상할 시간이 주어집니다. 섬의 문화와 사람들의 뜻을 소중히 하여, 바다 너머의 세계와 당당히 마주하십시오.',
    en: 'In Honolulu, ʻIolani Palace recalls the independent Kingdom of Hawaiʻi. The reigns of Kalākaua and Liliʻuokalani speak of a nation determined to chart its own course in the Pacific. Imagine its future. Let the culture of the islands and the wishes of their people guide your dealings overseas.',
  },
  'tonga-empire': {
    ko: '라파하의 왕릉에는 투이통가 왕조의 긴 기억이 남아 있습니다. 섬들을 잇는 권위와 관계는 통가를 넘어 태평양의 이웃들에게도 영향을 전했습니다. 이제 당신은 바다로 이어진 세계를 이끌어 갑니다. 먼 항해만큼 깊은 신뢰를 쌓아, 흩어진 섬들이 함께 미래를 바라보게 하십시오.',
    en: 'The royal tombs at Lapaha preserve the long history of the Tuʻi Tonga dynasty. The ties that linked these islands carried Tonga’s influence far into the Pacific. You lead a world joined by sea. Build trust as enduring as the voyages are long, and give the islands a future in common.',
  },
  maori: {
    ko: '마오리의 화카파파는 사람과 조상, 살아 있는 세계를 관계로 이어 줍니다. 세대를 건너 전해진 이야기는 땅에 대한 기억과 공동체의 자리를 함께 담고 있습니다. 당신도 그 긴 연결 속에서 자신의 시대를 맞이합니다. 물려받은 지혜에 귀 기울이며, 다음 세대가 이어 말할 이야기를 만들어 가십시오.',
    en: 'For Māori, whakapapa connects people to their ancestors and the living world. Stories passed down through generations carry memories of the land and each community’s place in it. Your own time is part of that long line. Listen to the wisdom you inherit and shape a story the next generation can tell.',
  },
  'pirate-republic': {
    ko: '나소의 얕은 바다와 항구는 해적들에게 거점이 되었습니다. 왕실의 통제가 약해진 틈에서 모인 이들의 질서는 경쟁과 불안 속에 오래 버티지 못했습니다. 이제 당신 앞에는 항해의 대담함만으로 풀 수 없는 과제가 놓입니다. 서로 다른 이들의 약속을 굳게 묶어, 파도 너머의 내일까지 지켜낼 길을 찾으십시오.',
    en: 'Nassau’s shallow waters gave pirates a haven as royal control weakened. Rivalries soon broke the fragile order they had built ashore. Seamanship alone will not settle the quarrels that await you. Can you win the trust of rival crews and make a promise hold beyond the next tide?',
  },
} satisfies Record<Exclude<Civilization, DraftCivilization>, { ko: string; en: string }>;
