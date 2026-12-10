// Ripplecast: every kind of catch, and how each one is drawn (a small pixel picture, also used for the 3D model).
export const RARITY = [null,
  { name: '흔함', color: '#8f9b94', w: 52, price: [8, 30] },
  { name: '보통', color: '#4f9e63', w: 28, price: [35, 90] },
  { name: '희귀', color: '#3f86c9', w: 13, price: [120, 260] },
  { name: '아주 희귀', color: '#8c5fd0', w: 5, price: [400, 900] },
  { name: '전설', color: '#d8961a', w: 1.2, price: [1500, 3500] },
];
export const HOMES = { pond: '연못', river: '강', sea: '바다', event: '이벤트' };
export const TIMES = { a: '언제나', d: '낮', n: '밤' };

// [name, rarity, time, min cm, max cm, shape, back, belly, fin/pattern colour, pattern, note, (event)]
// pattern: v bars, h stripe, s spots, w waves, r rainbow, g glow, d one big dot
const RAW = {
  pond: [
    ['송사리', 1, 'a', 2, 4, 'slim', '8fa39a', 'e6efe8', 'a8bdb4', '', '작은 무리를 지어 다녀요.'],
    ['참붕어', 1, 'a', 5, 12, 'deep', '7f8a5e', 'dfe0bf', '6f7650', '', '연못 어디서나 만날 수 있어요.'],
    ['붕어', 1, 'a', 10, 35, 'deep', '8a7a45', 'd9c98e', '6e6038', '', '낚시꾼의 오랜 친구.'],
    ['블루길', 1, 'd', 8, 20, 'deep', '4f6f8f', 'e3c27a', '3f5670', 'v', '아가미 끝에 남색 점이 있어요.'],
    ['버들붕어', 1, 'd', 4, 8, 'deep', '7d8f6a', 'c9d3a8', 'b44a3a', 'v', '지느러미 끝이 붉어요.'],
    ['왜몰개', 1, 'd', 3, 7, 'slim', 'a09a7a', 'ece6cf', 'c99a6a', '', '물풀 사이에 숨어 지내요.'],
    ['미꾸라지', 1, 'a', 8, 18, 'eel', '6e6448', 'cfc29a', '5e5438', 's', '진흙 속을 좋아해요.'],
    ['물방개', 1, 'n', 2, 4, 'bug', '2f3a2a', '4a5a3a', '6a7a4a', '', '물고기는 아니지만 반가워요.'],
    ['빙어', 1, 'a', 8, 15, 'slim', 'b9c9d2', 'f2f6f8', 'cfdfe6', 'h', '몸이 살짝 비쳐요.'],
    ['각시붕어', 2, 'd', 4, 7, 'deep', '8f8fa8', 'e8d6dc', 'd8667a', '', '봄이면 몸빛이 고와져요.'],
    ['떡붕어', 2, 'a', 20, 45, 'deep', '8c8f7d', 'dcdcc8', '6f7262', '', '붕어보다 등이 높아요.'],
    ['잉어', 2, 'a', 30, 90, 'deep', 'a0773a', 'e6cf8c', '8a5a2a', '', '수염이 두 쌍 있어요.'],
    ['향어', 2, 'd', 30, 70, 'deep', '6f6a5a', 'cfc7b0', '5f5a4a', '', '비늘이 듬성듬성해요.'],
    ['금붕어', 2, 'd', 5, 15, 'round', 'f07a2a', 'ffc070', 'f0a050', '', '누가 풀어 준 걸까요?'],
    ['배스', 2, 'd', 20, 55, 'slim', '5e7a4a', 'e0e0c0', '4e6a3a', 'h', '입이 아주 커요.'],
    ['납자루', 2, 'd', 6, 10, 'deep', '7a8aa0', 'e0d8e8', '8a7aa8', 'h', '조개 속에 알을 낳아요.'],
    ['동사리', 2, 'n', 8, 15, 'slim', '6a5a40', 'c8b890', '4a3a20', 's', '바닥에 가만히 붙어 있어요.'],
    ['메기', 2, 'n', 30, 80, 'cat', '4a4a3a', 'b8b0a0', '3a3a2a', '', '밤이 되면 바빠져요.'],
    ['가재', 2, 'n', 5, 12, 'crab', '9a4a3a', 'c87a5a', '7a3a2a', '', '집게를 조심하세요.'],
    ['꼬마 가물치', 2, 'a', 15, 30, 'slim', '4f5a40', 'b0b090', '2f3a20', 's', '벌써 눈빛이 매서워요.'],
    ['드렁허리', 3, 'n', 25, 60, 'eel', '8a6a3a', 'd0b070', '5a4a1a', 's', '숨을 쉬러 고개를 내밀어요.'],
    ['가물치', 3, 'a', 40, 90, 'slim', '3f4a32', 'a8a888', '1f2a12', 's', '연못의 사냥꾼.'],
    ['자라', 3, 'a', 15, 35, 'turtle', '5a6a48', 'c8c09a', '3a4a28', 's', '등껍질이 말랑해요.'],
    ['비단잉어', 3, 'd', 30, 80, 'deep', 'f4f1ea', 'ffffff', 'e85a3a', 's', '흰 바탕에 붉은 무늬.'],
    ['얼룩동사리', 3, 'n', 10, 25, 'slim', '7a6a4a', 'd0c090', '3a2a1a', 's', '얼룩이 저마다 달라요.'],
    ['수련 송사리', 3, 'd', 3, 5, 'slim', 'e8a0b8', 'fbe0ea', 'f5b8cc', '', '수련 잎 그늘을 좋아해요.'],
    ['이끼 메기', 3, 'n', 40, 90, 'cat', '4a6a3a', 'a0b880', '2a4a1a', 's', '등에 이끼가 자라요.'],
    ['잔물결 붕어', 3, 'a', 15, 40, 'deep', '5a8aa8', 'd8e8f0', '3a6a88', 'w', '물결무늬 비늘이 반짝여요.'],
    ['무지개 금붕어', 4, 'd', 8, 18, 'round', 'f07a8a', 'ffe0a0', '8ad0f0', 'r', '보는 쪽마다 색이 달라요.'],
    ['연꽃 잉어', 4, 'd', 40, 90, 'deep', 'f8c8d8', 'fff4f8', 'f07aa0', 's', '연꽃이 필 때 나타난대요.'],
    ['달빛 금붕어', 4, 'n', 8, 18, 'round', 'b8d0f0', 'eef4ff', 'd8e4ff', 'g', '달이 뜨면 은은하게 빛나요.'],
    ['유리 송사리', 4, 'n', 3, 6, 'slim', 'cfe9ef', 'f4fcfe', 'e0f4f8', 'g', '뼈까지 비쳐 보여요.'],
    ['나비 잉어', 4, 'd', 40, 80, 'fancy', 'f0a040', 'fff0c8', 'f8d090', 's', '지느러미가 날개 같아요.'],
    ['늪의 주인', 5, 'n', 120, 200, 'cat', '2f3428', '8a8a70', '1f2418', '', '아무도 본 적 없다던 그 메기.'],
    ['황금 잉어', 5, 'a', 60, 110, 'deep', 'e8b820', 'fff0a0', 'd89810', 'g', '행운을 부른대요.'],
    ['별무늬 자라', 5, 'n', 30, 60, 'turtle', '2a3a5a', 'b0b8d0', 'f8e070', 's', '등에 별자리가 새겨져 있어요.'],
  ],
  river: [
    ['피라미', 1, 'a', 8, 15, 'slim', '6f8aa0', 'eef0f0', 'e07a6a', 'v', '여름엔 몸에 분홍빛이 돌아요.'],
    ['갈겨니', 1, 'd', 10, 18, 'slim', '7a8a6a', 'e8ecd8', 'd8a040', 'h', '눈이 커다래요.'],
    ['버들치', 1, 'a', 8, 15, 'slim', '8a7a5a', 'e0d8c0', '5a4a2a', 's', '맑은 물에서만 살아요.'],
    ['돌고기', 1, 'a', 8, 12, 'slim', '7a6a50', 'd8ccb0', '4a3a20', 'h', '돌 틈을 좋아해요.'],
    ['모래무지', 1, 'd', 10, 20, 'slim', 'b8a888', 'f0e8d8', '7a6a4a', 's', '모래 속에 쏙 숨어요.'],
    ['꾹저구', 1, 'd', 5, 10, 'slim', '8a8060', 'd8d0b0', '5a5030', 's', '머리가 동글동글.'],
    ['새미', 1, 'a', 8, 15, 'slim', '7a7a68', 'e0e0d0', '4a4a38', 'h', '여울에서 무리 지어 놀아요.'],
    ['돌마자', 1, 'a', 6, 10, 'slim', '9a9078', 'e0dcc8', '5a5038', 's', '바닥 돌에 붙어 살아요.'],
    ['끄리', 2, 'd', 20, 40, 'slim', '5a7a9a', 'e8eef0', 'd07060', '', '입 모양이 웃는 것 같아요.'],
    ['누치', 2, 'a', 30, 60, 'slim', '9a9a88', 'e8e8dc', '7a7a68', '', '강의 터줏대감.'],
    ['쉬리', 2, 'd', 8, 13, 'slim', '4a5a8a', 'f0f0f0', 'e8b040', 'h', '우리 강에만 사는 고운 물고기.'],
    ['꺽지', 2, 'n', 10, 25, 'deep', '5a6a4a', 'c0c8a8', '2a3a1a', 's', '아가미에 파란 점이 있어요.'],
    ['동자개', 2, 'n', 15, 30, 'cat', 'b8902a', 'e8d080', '6a4a0a', 's', '잡으면 빠가빠가 울어요.'],
    ['꺽저기', 2, 'd', 8, 13, 'deep', '6a6a4a', 'c8c8a0', '3a3a1a', 'v', '꺽지의 작은 사촌.'],
    ['강준치', 2, 'a', 40, 90, 'slim', 'b8c8d0', 'f4f8fa', '98a8b0', '', '은빛 몸이 길쭉해요.'],
    ['은어', 2, 'd', 15, 30, 'slim', '8aa0a0', 'eef4f0', 'e0c060', '', '수박 향이 난대요.'],
    ['송어', 2, 'd', 25, 60, 'slim', '6a7a6a', 'e8e0d0', '3a4a3a', 's', '차가운 물을 좋아해요.'],
    ['참게', 2, 'n', 5, 10, 'crab', '5a5a3a', 'a0a070', '4a4a2a', '', '집게발에 털이 났어요.'],
    ['퉁가리', 2, 'n', 8, 12, 'cat', '9a6a3a', 'd8b080', '7a5a2a', '', '지느러미 가시를 조심.'],
    ['미유기', 2, 'n', 20, 40, 'cat', '6a6a5a', 'c8c8b8', '4a4a3a', '', '산골 계곡의 메기.'],
    ['산천어', 3, 'd', 20, 35, 'slim', '5a6a7a', 'e8e0e0', 'e07a8a', 's', '몸에 둥근 무늬가 줄지어 있어요.'],
    ['열목어', 3, 'd', 30, 70, 'slim', '8a6a5a', 'e0d0c0', '4a2a1a', 's', '차고 맑은 물에만 살아요.'],
    ['쏘가리', 3, 'n', 25, 60, 'deep', 'a8903a', 'e8d8a0', '4a3a0a', 's', '표범 무늬의 강 사냥꾼.'],
    ['뱀장어', 3, 'n', 40, 100, 'eel', '3a4a3a', 'b8c0a0', '2a3a2a', '', '먼 바다에서 돌아왔어요.'],
    ['무지개송어', 3, 'd', 30, 70, 'slim', '6a8a7a', 'f0e8e8', 'e8708a', 'h', '옆구리에 분홍 띠가 있어요.'],
    ['연어', 3, 'a', 50, 90, 'big', '5a6a7a', 'e8e0e0', '3a4a5a', 's', '태어난 강으로 돌아와요.'],
    ['칠성장어', 3, 'n', 30, 60, 'eel', '5a5a4a', 'c0b8a0', '2a2a1a', 's', '옆에 구멍이 일곱 개.'],
    ['어름치', 3, 'd', 20, 40, 'slim', '8a8a7a', 'e8e8e0', '3a3a3a', 's', '점이 줄지어 박혀 있어요.'],
    ['이끼 송어', 3, 'a', 30, 60, 'slim', '5a7a4a', 'd0e0b0', '3a5a2a', 's', '강바닥 이끼를 닮았어요.'],
    ['철갑상어', 4, 'a', 80, 200, 'big', '6a7070', 'c8d0d0', '4a5050', 'v', '공룡 시대부터 살았대요.'],
    ['황쏘가리', 4, 'n', 25, 50, 'deep', 'f0c030', 'fff0a0', 'c89010', 's', '온몸이 노란 쏘가리.'],
    ['물빛 은어', 4, 'd', 15, 30, 'slim', '8ad8d8', 'f0ffff', 'b8f0f0', 'g', '물속에서 빛이 일렁여요.'],
    ['은빛 연어', 4, 'a', 70, 110, 'big', 'b8c8d8', 'f8fcff', '98a8b8', 'g', '달빛을 머금은 비늘.'],
    ['새벽 송어', 4, 'd', 40, 70, 'slim', 'e8a078', 'fff0e0', 'f0b890', 'h', '동틀 무렵의 색을 닮았어요.'],
    ['여울의 왕', 5, 'n', 60, 90, 'deep', 'c8a030', 'fff0b0', '4a3a10', 's', '오래 산 쏘가리의 왕.'],
    ['청룡 장어', 5, 'n', 100, 180, 'eel', '2a5a9a', 'a8d0f0', '1a4a8a', 'g', '비늘이 푸르게 번뜩여요.'],
  ],
  sea: [
    ['망둥어', 1, 'a', 8, 20, 'slim', '8a8a6a', 'd8d8c0', '5a5a3a', 's', '갯벌에서 폴짝폴짝.'],
    ['전갱이', 1, 'd', 15, 30, 'slim', '6a8aa0', 'eef2f4', 'e0d070', 'h', '옆줄에 딱딱한 비늘이 있어요.'],
    ['고등어', 1, 'a', 25, 45, 'slim', '3a7a8a', 'eef4f4', '2a5a6a', 'w', '등에 물결무늬.'],
    ['학공치', 1, 'd', 20, 35, 'long', '6a9aa8', 'f0f8fa', 'e05a4a', '', '아래턱 끝이 빨개요.'],
    ['놀래기', 1, 'd', 10, 25, 'slim', '4aa08a', 'f0d0a0', 'e07a5a', 'h', '알록달록 바닷가 단골.'],
    ['노래미', 1, 'a', 15, 30, 'slim', '7a6a4a', 'd0c0a0', '4a3a1a', 's', '바위틈에 살아요.'],
    ['해파리', 1, 'a', 10, 40, 'jelly', 'c8d8f0', 'eef4ff', 'b8c8e8', 'g', '물고기는 아니지만 예뻐요.'],
    ['볼락', 2, 'n', 15, 30, 'deep', '6a5a4a', 'c8b8a0', '3a2a1a', 'v', '눈이 커다래요.'],
    ['우럭', 2, 'n', 20, 50, 'deep', '4a4a40', 'a8a898', '2a2a20', 's', '바위에 숨어 지내요.'],
    ['감성돔', 2, 'a', 25, 50, 'deep', '4a5058', 'c8ccd0', '2a3038', '', '은빛 섞인 검은 돔.'],
    ['광어', 2, 'a', 30, 80, 'flat', '7a6a50', 'e8e0d0', '4a3a20', 's', '눈이 한쪽에 몰려 있어요.'],
    ['도다리', 2, 'd', 20, 40, 'flat', '8a7a5a', 'f0e8d8', '5a4a2a', 's', '봄이 제철이에요.'],
    ['쥐치', 2, 'd', 15, 30, 'deep', '9a9070', 'e0d8b8', '6a6040', 's', '입이 쪼끄매요.'],
    ['복어', 2, 'a', 10, 30, 'round', '8a8a5a', 'f4f4e8', '4a4a1a', 's', '화나면 부풀어요.'],
    ['오징어', 2, 'n', 20, 40, 'squid', 'e8c8b8', 'fff0e8', 'c88878', 's', '불빛을 따라 올라와요.'],
    ['꽃게', 2, 'n', 10, 20, 'crab', '4a6a8a', 'c8d8e8', 'e07a5a', 's', '옆으로 걸어요.'],
    ['농어', 2, 'a', 40, 90, 'slim', '8a9aa0', 'eef2f4', '4a5a60', 's', '어릴 땐 점박이였어요.'],
    ['쏨뱅이', 2, 'n', 15, 30, 'deep', 'b85a3a', 'e8a080', '7a2a1a', 's', '가시가 많아요.'],
    ['벵에돔', 2, 'd', 20, 45, 'deep', '3a4a4a', '8a9a98', '2a3a3a', '', '파도 치는 갯바위의 손님.'],
    ['흰동가리', 2, 'd', 6, 11, 'slim', 'f08a3a', 'ffb070', 'f8f8f8', 'v', '말미잘 속에 살아요.'],
    ['참돔', 3, 'a', 30, 80, 'deep', 'e87a7a', 'ffd8d0', '6ab0e0', 's', '분홍 몸에 푸른 점이 고와요.'],
    ['갈치', 3, 'n', 60, 150, 'eel', 'c8d0d8', 'f4f8fc', 'a8b0b8', 'g', '칼처럼 반짝여요.'],
    ['문어', 3, 'a', 40, 100, 'octo', 'b8684a', 'e8a888', '88381a', 's', '머리가 좋아요.'],
    ['방어', 3, 'a', 50, 100, 'big', '5a7a9a', 'eef2f4', 'e0c040', 'h', '노란 띠가 지나가요.'],
    ['삼치', 3, 'd', 50, 100, 'slim', '5a7a9a', 'eef2f8', '3a5a7a', 's', '아주 빠르게 헤엄쳐요.'],
    ['가오리', 3, 'a', 40, 100, 'ray', '8a7a60', 'e8e0d0', '5a4a30', 's', '바닷속을 날듯이 헤엄쳐요.'],
    ['돌돔', 3, 'd', 30, 60, 'deep', '5a5a4a', 'e8e8d8', '2a2a2a', 'v', '줄무늬 일곱 개.'],
    ['나비고기', 3, 'd', 10, 18, 'deep', 'f0d040', 'fff8c0', '3a3a3a', 'v', '산호초에서 왔나 봐요.'],
    ['곰치', 3, 'n', 60, 150, 'eel', '6a6a3a', 'c8c890', '3a3a1a', 's', '입을 벌리고 있지만 순해요.'],
    ['달고기', 3, 'a', 30, 60, 'deep', 'a8b0b0', 'e8f0f0', '3a3a3a', 'd', '몸 가운데 커다란 점이 하나.'],
    ['참치', 4, 'a', 100, 250, 'big', '2a4a7a', 'e8eef4', 'e0c030', '', '바다를 가로지르는 여행자.'],
    ['붉바리', 4, 'n', 30, 60, 'deep', 'd8604a', 'f8c0a8', '9a301a', 's', '붉은 점이 흩뿌려져 있어요.'],
    ['개복치', 4, 'd', 100, 250, 'mola', 'a8b0b8', 'e8eef0', '8890a0', '', '느긋함의 대명사.'],
    ['별빛 가오리', 4, 'n', 60, 140, 'ray', '2a3a5a', '8a9ac0', 'f8f0c0', 's', '등에 별이 박혀 있어요.'],
    ['산호 도미', 4, 'd', 30, 60, 'deep', 'f08a7a', 'ffe0d8', 'f8b0a0', 'g', '산호처럼 은은한 분홍.'],
    ['무지개 놀래기', 4, 'd', 15, 30, 'slim', '5ab8c8', 'f8e0a0', 'f08ab8', 'r', '몸에 무지개가 흘러요.'],
    ['청새치', 5, 'd', 200, 400, 'marlin', '2a5a9a', 'e8f0f8', '1a4a8a', 'v', '창 같은 부리를 가진 바다의 왕.'],
    ['심해 아귀', 5, 'n', 40, 100, 'angler', '3a3048', '7a7090', 'f0e070', '', '머리 위 등불로 길을 밝혀요.'],
  ],
  event: [
    ['황금 비늘 붕어', 5, 'a', 20, 45, 'deep', 'f0c020', 'fff4a0', 'e0a010', 'g', '황금 물결이 일 때만 와요.', 'gold'],
    ['별똥 송사리', 5, 'a', 3, 6, 'slim', '4a5a9a', 'e8ecff', 'f8e070', 's', '유성과 함께 떨어졌대요.', 'meteor'],
    ['무지개 비늘 잉어', 5, 'a', 40, 90, 'deep', 'f07a7a', 'fff0c0', '7ac8f0', 'r', '무지개가 뜬 날의 선물.', 'rainbow'],
    ['진주 조개', 4, 'a', 8, 15, 'shell', 'e8d8e0', 'f8f0f4', 'c8b8c8', 'v', '떠돌이 상인이 탐내던 진주.', 'merchant'],
    ['깃털 지느러미 송어', 4, 'a', 30, 60, 'fancy', '8a9ab8', 'f0f4ff', 'e8eef8', 'h', '철새를 따라온 물고기.', 'birds'],
    ['안개 물고기', 5, 'a', 20, 40, 'slim', 'd8e0e8', 'ffffff', 'c8d0d8', 'g', '안개 속에서만 보여요.', 'fog'],
    ['반딧불 메기', 4, 'a', 30, 70, 'cat', '2a3a2a', '8a9a7a', 'e8f070', 's', '몸에서 작은 불빛이 반짝여요.', 'firefly'],
    ['아기 고래', 5, 'a', 200, 400, 'whale', '4a6a9a', 'c8d8e8', '3a5a8a', '', '엄마를 따라왔대요. 잠깐 인사만 하고 보내 줘요.', 'whale'],
    ['벚꽃 송어', 4, 'a', 30, 60, 'slim', 'f0b0c8', 'fff0f4', 'e890b0', 's', '꽃잎을 닮은 점무늬.', 'petals'],
    ['여우비 은어', 4, 'a', 15, 30, 'slim', 'a0c8d8', 'f4fcff', 'f0d070', 'g', '해가 난 채 비가 오면 나타나요.', 'sunshower'],
  ],
};

const hashStr = (s) => { let h = 2166136261; for (const ch of s) { h ^= ch.codePointAt(0); h = Math.imul(h, 16777619); } return ((h >>> 0) % 100000) / 100000; };
export const FISH = [];
for (const [home, list] of Object.entries(RAW)) for (const r of list) {
  const [name, rarity, time, min, max, shape, back, belly, fin, pattern, note, event] = r;
  const [p0, p1] = RARITY[rarity].price;
  FISH.push({ id: FISH.length, name, home, rarity, time, min, max, shape, back: '#' + back, belly: '#' + belly, fin: '#' + fin,
    pattern, note, event: event || null, base: Math.round(p0 + (p1 - p0) * hashStr(name)) });
}

// ------------------------------------------------------------------ colour helpers
const rgb = (c) => [parseInt(c.slice(1, 3), 16), parseInt(c.slice(3, 5), 16), parseInt(c.slice(5, 7), 16)];
const hex = (a) => '#' + a.map((v) => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0')).join('');
export const mix = (a, b, t) => { const A = rgb(a), B = rgb(b); return hex(A.map((v, i) => v + (B[i] - v) * t)); };
export const shade = (a, k) => hex(rgb(a).map((v) => v * k));
function hsl(h, s, l) {
  const k = (n) => (n + h / 30) % 12, a = s * Math.min(l, 1 - l);
  const f = (n) => l - a * Math.max(-1, Math.min(k(n) - 3, Math.min(9 - k(n), 1)));
  return hex([f(0) * 255, f(8) * 255, f(4) * 255]);
}
const rnd = (x, y, z) => { const s = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return s - Math.floor(s); };
const smooth = (a, b, t) => { const k = Math.max(0, Math.min(1, (t - a) / (b - a))); return k * k * (3 - 2 * k); };

// ------------------------------------------------------------------ pictures
export const SW = 30, SH = 16;
const SHAPES = {
  slim: { L: 0.58, H: 0.36, tail: 0.17, dorsal: 0.32 },
  deep: { L: 0.5, H: 0.68, tail: 0.16, dorsal: 0.3, taper: 1.5 },
  round: { L: 0.42, H: 0.74, tail: 0.13, dorsal: 0.22, taper: 2 },
  eel: { L: 0.86, H: 0.2, tail: 0, ridge: true, taper: 1.2, noGill: true },
  cat: { L: 0.64, H: 0.36, tail: 0.14, dorsal: 0.2, whisk: true },
  fancy: { L: 0.44, H: 0.56, tail: 0.3, tailH: 1.5, dorsal: 0.55, dorsalW: 1.1 },
  big: { L: 0.62, H: 0.46, tail: 0.2, fork: true, dorsal: 0.3 },
  flat: { L: 0.58, H: 0.56, tail: 0.13, fringe: true, flatEyes: true, taper: 1.6 },
  long: { L: 0.6, H: 0.22, tail: 0.14, bill: 0.14, dorsal: 0.2 },
  marlin: { L: 0.56, H: 0.34, tail: 0.18, fork: true, bill: 0.18, dorsal: 0.75, dorsalW: 1.2 },
  mola: { L: 0.4, H: 0.66, tail: 0.05, dorsal: 0.4, dorsalW: 0.3, dorsalAt: -0.35, anal: 0.4, taper: 2.2 },
  angler: { L: 0.46, H: 0.62, tail: 0.12, dorsal: 0.1, lure: true, taper: 2 },
};
// the ones that are not fish-shaped: B back, b belly, F fin, E eye, W white
const ART = {
  crab: ['..F..............F..', '.FF..............FF.', '.F.F............F.F.', '..F..............F..',
    '...F...BBBBBB...F...', '....FBBBBBBBBBBF....', '...BBBEBBBBBBEBBB...', '...BBBBBBBBBBBBBB...',
    '....bbbbbbbbbbbb....', '...F.F.F....F.F.F..', '..F.F.F......F.F.F.'],
  turtle: ['.......BBBBBBBB.........', '.....BBBBBBBBBBBB.......', '....BBBBBBBBBBBBBB......', '...BBBBBBBBBBBBBBBBFFF..',
    '..bbbbbbbbbbbbbbbbbFFEF.', '..FF..............FFFF..', '.FFF...........FFF......'],
  ray: ['...........BB...........', '.........BBBBBB.........', '......BBBBBBBBBBBB......', '...BBBBBBBBBBBBBBBBBB...',
    'BBBBBBBBBEBBBBEBBBBBBBBB', '.BBBBBBBBBBBBBBBBBBBBBB.', '...BBBBBBBBBBBBBBBBBB...', '......BBBBBBBBBBBB......',
    '.........BBBBBB.........', '...........FF...........', '...........FF...........', '............F...........', '............F...........'],
  squid: ['.....BB.....', '....BBBB....', '...BBBBBB...', '..FBBBBBBF..', '.FFBBBBBBFF.', '...BBBBBB...', '...BBBBBB...',
    '...BEBBEB...', '...bbbbbb...', '..F.F..F.F..', '..F.F..F.F..', '.F..F..F..F.', '.F.F....F.F.'],
  octo: ['....BBBBBB....', '..BBBBBBBBBB..', '.BBBBBBBBBBBB.', '.BBBBBBBBBBBB.', '.BBEBBBBBBEBB.', '..BBBBBBBBBB..',
    '..bbbbbbbbbb..', '.bb.bb..bb.bb.', 'bb..b....b..bb', 'b..bb....bb..b', '...b......b...'],
  jelly: ['....BBBBBB....', '..BBBBBBBBBB..', '.BBBBBBBBBBBB.', 'BBBBBBBBBBBBBB', 'bbbbbbbbbbbbbb', '.F.F..F..F.F..',
    '.F..F.F.F..F..', '..F.F..F.F.F..', '..F..F.F..F...', '...F.F..F.F...'],
  bug: ['.F........F.', '..F......F..', '...BBBBBB...', '..BBEBBEBB..', 'F.BBBBBBBB.F', '.FBBBBBBBBF.', 'F.BBBBBBBB.F',
    '.FBBBBBBBBF.', '..BBBBBBBB..', '...BBBBBB...', '....BBBB....'],
  shell: ['.....BBBBBB.....', '...BBBBBBBBBB...', '..BBBBBBBBBBBB..', '.BBBBBBBBBBBBBB.', 'BBBBBBBBBBBBBBBB', 'bbbbbbbbbbbbbbbb', '.......WW.......'],
  whale: ['..............BBBBBBBB.......', '..........BBBBBBBBBBBBBBB....', 'FF.....BBBBBBBBBBBBBBBBBBBB..', '.FF..BBBBBBBBBBBBBBBBBBBBBBB.',
    '..FFBBBBBBBBBBBBBBBBBBBBEBBBB', '.FF..bbbbbbbbbbbbbbbbbbbbbbbb', 'FF.....bbbbbbbbbbbbbbbbbbbbb.', '............FFF.......bbbb...', '.............FF..............'],
};
const blank = () => Array.from({ length: SH }, () => Array(SW).fill(null));

function generic(P) {
  const g = blank(), set = (x, y, r, only) => { if (x >= 0 && y >= 0 && x < SW && y < SH && (!only || only.includes(g[y][x]))) g[y][x] = r; };
  const tail = Math.round(P.tail * SW), bill = Math.round((P.bill || 0) * SW), len = Math.round(P.L * SW);
  const x0 = Math.floor((SW - tail - len - bill) / 2) + tail;
  const dRows = Math.round((P.dorsal || 0) * SH * 0.5), aRows = Math.round((P.anal || 0) * SH * 0.5);
  const cy = (SH - 1) / 2 + (dRows > 3 && !aRows ? 1.5 : 0);
  const ry = Math.max(1.2, Math.min(P.H * SH / 2, cy - Math.max(1, dRows > 3 ? dRows : 1), SH - 1 - cy - Math.max(0.5, aRows)));
  const rx = len / 2, cx = x0 + rx - 0.5;
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const dx = (x - cx) / rx, dy = (y - cy) / ry;
    if (Math.abs(dx) > 1) continue;
    if (Math.pow(Math.abs(dx), dx < 0 ? P.taper || 1.7 : 2.4) + dy * dy <= 1) g[y][x] = 'B';
  }
  const tops = [], bots = [];
  for (let x = 0; x < SW; x++) { tops[x] = -1; bots[x] = -1; for (let y = 0; y < SH; y++) if (g[y][x] === 'B') { if (tops[x] < 0) tops[x] = y; bots[x] = y; } }
  if (!P.noGill) { const gx = Math.round(cx + rx * 0.32); for (let y = tops[gx] + 1; y < bots[gx]; y++) if (Math.abs(y - cy) < ry * 0.55) set(gx, y, 'G'); }
  if (tail) for (let x = x0 - tail; x < x0; x++) {
    const u = (x0 - x) / tail, hh = ry * (0.2 + 0.85 * u) * (P.tailH || 1);
    for (let y = 0; y < SH; y++) {
      const d = Math.abs(y - cy);
      if (d > hh + 0.01 || (P.fork && u > 0.55 && d < hh * 0.45)) continue;
      if (!g[y][x]) g[y][x] = 'F';
    }
  }
  const fin = (xp, half, rows, up) => {
    for (let x = Math.ceil(xp - half); x <= xp + half; x++) {
      if (x < 0 || x >= SW || tops[x] < 0) continue;
      const k = x < xp ? 1 - (xp - x) / half : 1 - (x - xp) / (half * 0.6);
      const hgt = Math.round(rows * Math.max(0, k) + 0.4);
      for (let i = 1; i <= hgt; i++) set(x, up ? tops[x] - i : bots[x] + i, 'F', [null]);
    }
  };
  if (dRows) fin(cx - rx * (P.dorsalAt ?? 0.1), rx * (P.dorsalW ?? 0.7) / 2, dRows, true);
  if (!P.ridge) fin(cx - rx * (aRows ? P.dorsalAt ?? 0.1 : 0.35), rx * (aRows ? P.dorsalW ?? 0.7 : 0.35) / 2, aRows || Math.max(1, Math.round(ry * 0.35)), false);
  if (P.ridge) for (let x = Math.round(cx - rx); x < cx + rx * 0.4; x++) if (tops[x] > 0) { set(x, tops[x] - 1, 'F', [null]); if (x < cx) set(x, bots[x] + 1, 'F', [null]); }
  if (P.fringe) for (let x = Math.round(cx - rx * 0.9); x < cx + rx * 0.5; x++) if (tops[x] >= 0) { set(x, tops[x] - 1, 'F', [null]); set(x, bots[x] + 1, 'F', [null]); }
  if (bill) { const y = Math.round(cy - ry * 0.12); for (let x = x0 + len - 1; x < x0 + len + bill; x++) set(x, y, 'K', [null, 'B']); }
  if (P.whisk) {
    const hx = Math.round(cx + rx), y1 = Math.round(cy + ry * 0.3);
    set(hx, y1, 'K', [null]); set(hx + 1, y1 + 1, 'K', [null]); set(hx + 2, y1 + 1, 'K', [null]); set(hx + 1, y1 - 1, 'K', [null]); set(hx + 2, y1 - 2, 'K', [null]);
  }
  if (P.lure) {
    const lx = Math.round(cx + rx * 0.45), ly = tops[lx];
    set(lx, ly - 1, 'K', [null]); set(lx, ly - 2, 'K', [null]); set(lx + 1, ly - 3, 'K', [null]); set(lx + 2, ly - 3, 'K', [null]); set(lx + 3, ly - 2, 'L', [null]);
  }
  const ex = Math.round(cx + rx * (P.flatEyes ? 0.5 : 0.62)), ey = Math.round(cy - ry * (P.flatEyes ? 0.6 : 0.28));
  set(ex, ey, 'E', ['B', 'G']);
  if (P.flatEyes) set(ex - 3, ey - 1, 'E', ['B', 'G']);
  if (ry >= 4.5) { set(ex - 1, ey, 'E', ['B', 'G']); set(ex, ey - 1, 'W', ['B', 'G']); }
  return { g, info: { x0: cx - rx, x1: cx + rx, top: cy - ry, bot: cy + ry, cx, cy } };
}
function ascii(rows) {
  const g = blank(), w = Math.max(...rows.map((r) => r.length));
  const ox = Math.floor((SW - w) / 2), oy = Math.floor((SH - rows.length) / 2);
  rows.forEach((r, y) => [...r].forEach((ch, x) => { if (ch !== '.') g[oy + y][ox + x] = ch; }));
  let x0 = SW, x1 = 0, top = SH, bot = 0;
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) if (g[y][x] === 'B' || g[y][x] === 'b') { x0 = Math.min(x0, x); x1 = Math.max(x1, x); top = Math.min(top, y); bot = Math.max(bot, y); }
  return { g, info: { x0, x1, top, bot, cx: (x0 + x1) / 2, cy: (top + bot) / 2 } };
}

const cache = new Map();
/** The fish's picture: px[y][x] colour or null, role[y][x] (B body, F fin, E eye...), and the box it fills. */
export function getSprite(f, gold = false) {
  const key = f.id + (gold ? 'g' : '');
  if (cache.has(key)) return cache.get(key);
  const { g, info } = ART[f.shape] ? ascii(ART[f.shape]) : generic(SHAPES[f.shape] || SHAPES.slim);
  let back = f.back, belly = f.belly, fin = f.fin;
  if (gold) { back = '#d9a414'; belly = '#fff0a0'; fin = '#f2c443'; }
  const px = blank();
  let bx0 = SW, bx1 = 0, by0 = SH, by1 = 0;
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    const r = g[y][x];
    if (!r) continue;
    bx0 = Math.min(bx0, x); bx1 = Math.max(bx1, x); by0 = Math.min(by0, y); by1 = Math.max(by1, y);
    let c;
    if (r === 'E') c = '#1c1c24';
    else if (r === 'W') c = '#ffffff';
    else if (r === 'L') c = '#fff6a0';
    else if (r === 'F') c = fin;
    else if (r === 'K') c = shade(back, 0.75);
    else if (r === 'b') c = belly;
    else {
      const t = (y - info.top) / Math.max(1, info.bot - info.top);
      c = mix(back, belly, smooth(0.35, 0.8, t));
      const p = gold && f.pattern !== 'g' ? 'g' : f.pattern;
      if (p === 'v' && (Math.round(x - info.x0) + 1) % 5 < 2 && t < 0.85) c = mix(c, fin, 0.75);
      else if (p === 'h' && t > 0.38 && t < 0.56) c = mix(c, fin, 0.8);
      else if (p === 's' && rnd(x, y, f.id) < 0.17 && t < 0.78) c = mix(c, fin, 0.8);
      else if (p === 'w' && t < 0.45 && (x + Math.round(Math.sin(y * 1.7) * 1.5)) % 3 === 0) c = shade(back, 0.7);
      else if (p === 'r') c = mix(c, hsl(((x - info.x0) / Math.max(1, info.x1 - info.x0)) * 300, 0.7, 0.66), 0.55);
      else if (p === 'g') { c = shade(c, 1.07); if (rnd(x, y, f.id + 7) < 0.12) c = mix(c, '#ffffff', 0.6); }
      else if (p === 'd') { const d = Math.hypot(x - info.cx, (y - info.cy) * 1.3); if (d < 1.7) c = '#2a2a30'; else if (d < 2.6) c = mix(c, '#ffffff', 0.3); }
      if (r === 'G') c = shade(c, 0.86);
    }
    px[y][x] = c;
  }
  // a darker rim, the way pixel fish are drawn
  const filled = (x, y) => x >= 0 && y >= 0 && x < SW && y < SH && g[y][x];
  const rim = px.map((row) => row.slice());
  for (let y = 0; y < SH; y++) for (let x = 0; x < SW; x++) {
    if (!g[y][x] || g[y][x] === 'E' || g[y][x] === 'L') continue;
    if (!filled(x - 1, y) || !filled(x + 1, y) || !filled(x, y - 1) || !filled(x, y + 1)) rim[y][x] = shade(px[y][x], 0.78);
  }
  const out = { px: rim, role: g, box: [bx0, by0, bx1, by1] };
  cache.set(key, out);
  return out;
}

/** Draw the fish into a canvas, as big as whole pixels allow; a shadow of it if it hasn't been caught yet. */
export function drawSprite(cv, f, { gold = false, silhouette = false } = {}) {
  const s = getSprite(f, gold), ctx = cv.getContext('2d');
  const [x0, y0, x1, y1] = s.box, w = x1 - x0 + 1, h = y1 - y0 + 1;
  const k = Math.max(1, Math.floor(Math.min(cv.width / w, cv.height / h)));
  const ox = Math.floor((cv.width - w * k) / 2), oy = Math.floor((cv.height - h * k) / 2);
  ctx.clearRect(0, 0, cv.width, cv.height);
  for (let y = y0; y <= y1; y++) for (let x = x0; x <= x1; x++) {
    const c = s.px[y][x];
    if (!c) continue;
    ctx.fillStyle = silhouette ? 'rgba(34, 70, 78, .22)' : c;
    ctx.fillRect(ox + (x - x0) * k, oy + (y - y0) * k, k, k);
  }
}
