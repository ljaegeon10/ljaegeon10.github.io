# 게임 라이브러리

https://ljaegeon10.github.io/ : STEMRUSH, The Well Below, Postmark, Ripplecast, Afterbell, Fusefall, Pingstorm, Haremware, 폴라리스를 한곳에서 고르고 실행하는 페이지입니다.

## Postmark (`diorama/`)

https://ljaegeon10.github.io/diorama/ : 레버로 섬의 길을 바꿔 우체부를 우체통까지 보내는 복셀 퍼즐입니다.
`levels.js`에 섬이, `logic.js`에 규칙과 풀이기(가장 적은 레버 횟수 계산)가, `game.js`에 그리기와 조작이 있습니다.

## Fusefall (`fusefall/`)

https://ljaegeon10.github.io/fusefall/ : 원소를 떨어뜨려 같은 것끼리 융합하는 퍼즐입니다. 수소에서 별까지 열한 단계가 있습니다.
`game.js` 하나에 원 물리, 그리기, 소리(Web Audio로 직접 만듦)가 모두 들어 있고, 그림 파일은 `icon.svg`뿐입니다.

## Pingstorm (`pingstorm/`)

https://ljaegeon10.github.io/pingstorm/ : 조준 한 번에 공을 전부 쏟아붓는 숫자 블록 깨기입니다. 고리, 레이저, 폭탄, 폭풍(번개)이 있습니다.
구성은 Fusefall과 같습니다. 두 게임의 순위표는 STEMRUSH 서버 `server.py`의 `GameBoards.BOARDS`에 있습니다.

## Haremware (`haremware/`)

https://ljaegeon10.github.io/haremware/ : 웨이퍼에서 PC 부품을 뽑아 조립하고, 부품을 맡은 동료들과 친해지는 게임입니다.
`parts.js`에 부품 자료가, `rules.js`에 규칙(호환, 전력, 발열, 병목, 벤치, 웨이퍼, 의뢰)이, `models.js`에 부품 3D 모델이, `scene.js`에 작업대가, `cast.js`에 동료들의 대사가, `bonds.js`에 메시지와 인연 스토리가, `sound.js`에 소리 재생이, `game.js`에 화면과 저장이 있습니다.
벤치 점수는 공개된 결과를 바탕으로 한 어림값입니다. 진행은 로그인하면 계정별 파일(STEMRUSH 서버의 `game_saves/<계정>/haremware.json`)에, 로그인하지 않으면 브라우저(`localStorage`의 `haremware`)에 저장됩니다(`save.js`). `art/`의 동료 그림은 이미지 모델(WAI-Illustrious)로 그렸습니다.

동료는 `alive.js`가 움직입니다. 그림 한 장(`art/<동료>.webp`)을 숨, 머리카락, 고개에 맞춰 조금씩 휘고, 얼굴 모음(`-face.webp`)에서 표정과 감은 눈, 벌린 입을 골라 얹습니다. 어디가 움직이는지는 `-map.png`에, 얼굴과 목의 자리는 `rig.js`에 있습니다. `-memory`가 붙은 것은 기념 장면이고, 눈과 비, 불빛, 카메라 움직임이 더해집니다. `-cut1`과 `-cut2`는 같은 날의 다른 장면이고, 마지막 인연 스토리의 어느 대사에서 나오는지는 `cuts.js`에 있습니다. 대사 맨 앞의 기호가 표정입니다: `+` 기쁨, `-` 속상함, `!` 놀람, `~` 부끄러움, `%` 삐짐, `=` 다정함, `^` 의기양양, 없으면 평소 얼굴, `*`는 지문.

소리는 모두 파일이고, 출처는 [`haremware/sound/README.md`](haremware/sound/README.md)에 있습니다. 곡 목록은 `sound/songs.js`에 있고, `date-<동료>`는 인연 스토리와 기념 장면에서만 나옵니다. `voice/<동료>/<번호>.mp3`의 번호는 한국어 대사를 FNV-1a로 셈한 값입니다. `cast.js`나 `bonds.js`의 대사를 고치면 그 줄은 새로 녹음할 때까지 소리 없이 글자만 나옵니다.

## 폴라리스 (`polarless/`)

https://ljaegeon10.github.io/polarless/ : 자전이 멈춘 행성을 가로지르는 횡스크롤 액션 플랫포머입니다. 여덟 장, 79단계가 있습니다.
`stages.js`에 단계 지도와 대사가(짧은 글로 적고 `build()`가 풀어 줍니다), `objs.js`에 톱니, 문, 종 같은 장치가, `game.js`에 조작, 적, 화면이, `bosses.js`에 큰 그림자 셋이, `story.js`에 첫 장면이, `names.js`에 이름표 글이, `pad.js`에 게임패드가, `echo.js`에 지난 기록의 그림자가, `level.js`에 난이도와 그림자 이름이, `touch.js`와 `hands.js`에 화면 버튼과 마우스·손가락 섞어 쓰기가, `save.js`에 저장이, `sound.js`에 소리 재생이 있습니다. `art/`는 배경과 인물을 코드로 그리는 부분입니다.
그림은 [pixelcore](https://github.com/xikhar/pixelcore)(MIT, `engine/`)로 그립니다. 주제곡 여덟은 이 게임을 위해 새로 썼고, 나머지 음악과 효과음은 CC0입니다. 출처는 [`polarless/snd/CREDITS.txt`](polarless/snd/CREDITS.txt)에 있습니다. 진행은 로그인하면 계정별 파일(STEMRUSH 서버의 `game_saves/<계정>/polarless.json`)에, 로그인하지 않으면 브라우저(`localStorage`의 `polarless1`)에 저장됩니다(`save.js`). 지난 길(`polarless1_e`)은 커서 브라우저에만 둡니다.
