[简体中文](README.md)　·　[繁體中文](README.zh-TW.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)　·　[한국어](README.ko.md)

# OnePicLive

**이미 그려진 일러스트를 브라우저에서 움직여 보세요. AI는 필요하지 않습니다.** 두 눈과 입의 위치를 맞추면 Live2D 모델과 레이어가 나뉜 PSD를 내보낼 수 있습니다. 계정, API 키, Python, 모델 가중치가 필요 없으며 그림은 기기 안에서 처리됩니다.

[**편집기 열기**](https://lennyy1116-a11y.github.io/OnePicLive/?lang=ko) · [**오프라인 버전**](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive.html) · [**편지 체험하기**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.html?lang=ko) · [**전체 동작 영상**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.mp4)

## 어디까지 할 수 있나요?

**기본 초상화**에서는 가벼운 고개 돌리기, 눈 깜박임, 시선 이동, 입 모양, 호흡, 머리카락의 부분적인 움직임을 만듭니다. 완성된 그림을 준비하고 세 지점을 확인하세요.

**〈부치지 못한 편지〉**는 별도로 제작한 팬 작품입니다. 53개 레이어와 33개 파라미터를 사용해 손가락 동작과 상호작용을 따로 만들었습니다. 가려진 부분을 그리는 과정에서 이미지 생성 AI를 활용했지만 재생하거나 도구를 사용할 때에는 AI가 필요 없습니다.

![OnePicLive · Asuka](docs/asuka-studio.jpg)

> 화면에 나온 의상, 손 자세, 편지 봉투는 불러오기 전에 이미 그려져 있었고 배경도 따로 제거했습니다. 눈과 입 조정 화면은 실제 미리보기입니다. 기본으로 제공하는 예제 캐릭터는 자체 제작한 Mira입니다.

봉투를 내밀 때 눌러서 편지를 받은 뒤 열어 보세요. 잠시 기다리면 다시 거둬들입니다. 해바라기 머리 장식도 눌러 보세요. 소리 없이 진행되며 5개 언어를 지원합니다. MP4는 7.6초 분량의 편지 전달 동작 전체이고, 선택에 따른 반응은 체험판에서 볼 수 있습니다.

## 처음 사용하기

1. 정면을 바라보는 한 명의 일러스트(PNG, JPG, WebP)를 엽니다. 눈을 뜨고 입을 다문 투명 배경 그림이 좋습니다.
2. 자동으로 표시된 점을 확인합니다. 필요하면 화면 왼쪽 눈, 오른쪽 눈, 입 중앙 순으로 찍으세요. 속눈썹은 포함하되 눈썹은 피하고, 눈을 감거나 입을 벌렸을 때 잔상이 없는지 확인하세요.
3. 적용한 후 인사 동작, 커서 따라가기, 수동 조절을 시험해 보세요. 입이 움직여도 음성은 생성되지 않습니다.
4. 모델 ZIP을 풀고 폴더 구조를 유지한 채 Cubism 5 호환 환경에서 `Portrait.model3.json`을 불러오세요. 다시 편집하려면 창을 닫기 전에 `.onepic` 프로젝트를 저장하세요.
5. 오프라인 버전은 HTML 파일을 내려받아 데스크톱 브라우저로 엽니다. 소스 코드가 보이면 [Releases](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest)에서 ZIP을 받아 압축을 푸세요.

![OnePicLive · 1-2-3](docs/asuka-quickstart.jpg)

## 결과물과 한계

기본 모델에는 파라미터 12개, 디포머 10개, 아트메시 7개, 동작 2개, 표정 3개, 물리 그룹 1개가 있습니다. 2048 × 2048 PSD에는 밑그림, 양쪽 눈, 눈을 감은 선 두 개, 닫힌 입과 열린 입 총 7개 레이어가 있습니다. 머리카락과 어깨는 영역별로 변형하며 가려진 면을 자동으로 그려 주지 않습니다.

`.onepic`에는 원래 배경이 포함된 변환 이미지가 들어 있으므로 공유에 주의하세요. `.cmo3` 및 `.can3` 파일은 내보내지 않습니다. Cubism Core와 Web Framework로 모델과 동작을 읽어 확인했으며, VTube Studio 실기 얼굴 추적은 테스트하지 않았습니다.

아스카의 스크린샷과 팬 작품은 시연 전용이며 MIT 라이선스 대상이 아닙니다.

[Mira ZIP](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive-Mira.zip) · [Developer notes](docs/DEVELOPMENT.md) · [MIT](LICENSE) · [Notices](THIRD_PARTY.md)
