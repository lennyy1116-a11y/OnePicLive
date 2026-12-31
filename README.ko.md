[简体中文](README.md)　·　[繁體中文](README.zh-TW.md)　·　[English](README.en.md)　·　[日本語](README.ja.md)　·　[한국어](README.ko.md)

# OnePicLive

**이미 그려진 일러스트를 브라우저에서 움직여 보세요. AI는 필요하지 않습니다.** 두 눈과 입의 위치를 맞추면 Live2D 모델과 레이어가 나뉜 PSD를 내보낼 수 있습니다. 계정, API 키, Python, 모델 가중치가 필요 없으며 그림은 기기 안에서 처리됩니다.

[**편집기 열기**](https://lennyy1116-a11y.github.io/OnePicLive/?lang=ko) · [**오프라인 버전**](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive.html) · [**편지 체험하기**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.html?lang=ko) · [**전체 동작 영상**](https://lennyy1116-a11y.github.io/OnePicLive/showcase/letter.mp4)

## 어디까지 할 수 있나요?

**기본 초상화**에서는 가벼운 고개 돌리기, 눈 깜박임, 시선 이동, 입 모양, 호흡, 머리카락의 부분적인 움직임을 만듭니다. 완성된 그림을 준비하고 세 지점을 확인하세요.

**편지 전달(Letter hand-off)**: 기존 팔이 보이지 않는 그림에 소매, 손바닥, 손가락, 봉투를 맞춥니다. 같은 크기의 투명 PNG로 부품을 교체하고 21개 레이어의 PSD나 직접 쓴 편지가 담긴 독립 HTML을 내보낼 수 있습니다.

**전신 리깅(Free 2D rig)**: 팔다리가 떨어진 정면 전신 그림을 열고 관절과 영역을 조정합니다. 손목이나 발목을 끌어 자세를 잡고 손을 교체하면 손가락을 각각 굽힐 수 있습니다. 서로 다른 시간에 키를 기록하고 전용 ZIP을 내보내세요(본 16개, 파라미터 45개, Action 동작).

**선택 사항: 3D 참고**. 외부에서 리깅한 GLB / VRM 파일의 첫 번째 동작을 평면에 투영합니다. 정적 모델은 한 자세만 가져옵니다. 3D 모델이나 가려진 부분을 생성하지 않습니다. 온라인 예시는 아스카의 상반신이므로 다리를 움직이려면 전신 그림을 여세요.

**〈부치지 못한 편지〉**는 별도로 제작한 팬 작품입니다. 53개 레이어와 33개 파라미터를 사용해 손가락 동작과 상호작용을 따로 만들었습니다. 가려진 부분을 그리는 과정에서 이미지 생성 AI를 활용했지만 재생하거나 도구를 사용할 때에는 AI가 필요 없습니다.

![OnePicLive · Asuka](docs/asuka-studio.jpg)

> 온라인 예시는 눈과 앞머리 영역이 미리 지정되어 있습니다. 다른 그림은 Adjust → Edit bangs, brows & eyes에서 앞머리, 눈썹, 눈의 경계를 직접 수정할 수 있습니다. 온라인 편지 모드에서는 팔과 봉투를 미리 지운 그림을 사용합니다. 오프라인 예제는 자체 제작한 Mira입니다.

봉투를 내밀 때 눌러서 편지를 받은 뒤 열어 보세요. 잠시 기다리면 다시 거둬들입니다. 해바라기 머리 장식도 눌러 보세요. 소리 없이 진행되며 5개 언어를 지원합니다. MP4는 7.6초 분량의 편지 전달 동작 전체이고, 선택에 따른 반응은 체험판에서 볼 수 있습니다.

## 처음 사용하기

1. 정면을 바라보는 한 명의 일러스트(PNG, JPG, WebP)를 엽니다. 눈을 뜨고 입을 다문 투명 배경 그림이 좋습니다.
2. 자동으로 표시된 점을 확인합니다. 필요하면 화면 왼쪽 눈, 오른쪽 눈, 입 중앙 순으로 찍으세요. 속눈썹은 포함하되 눈썹은 피하고, 눈을 감거나 입을 벌렸을 때 잔상이 없는지 확인하세요.
3. 적용한 후 인사 동작, 커서 따라가기, 수동 조절을 시험해 보세요. 입이 움직여도 음성은 생성되지 않습니다.
4. 모델 ZIP을 풀고 폴더 구조를 유지한 채 Cubism 5 호환 환경에서 `Portrait.model3.json`을 불러오세요. 다시 편집하려면 창을 닫기 전에 `.onepic` 프로젝트를 저장하세요.
5. 오프라인 버전은 HTML 파일을 내려받아 데스크톱 브라우저로 엽니다. 소스 코드가 보이면 [Releases](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest)에서 ZIP을 받아 압축을 푸세요.

![OnePicLive · 1-2-3](docs/asuka-quickstart.jpg)

## 결과물과 한계

기본 모델에는 파라미터 15개, 디포머 13개, 아트메시 10개, 동작 2개, 표정 3개, 물리 그룹 1개가 있습니다. 2048 × 2048 PSD에는 밑그림, 양쪽 눈, 눈을 감은 선 두 개, 닫힌 입, 열린 입, 양쪽 눈썹, 앞머리 등 총 10개 레이어가 있습니다. 머리카락과 어깨는 영역별로 변형하며 가려진 면을 자동으로 그려 주지 않습니다.

`.onepic`에는 원래 배경이 포함된 변환 이미지가 들어 있으므로 공유에 주의하세요. `.cmo3` 및 `.can3` 파일은 내보내지 않습니다. Cubism Core와 Web Framework로 모델과 동작을 읽어 확인했으며, VTube Studio 실기 얼굴 추적은 테스트하지 않았습니다.

아스카의 스크린샷과 팬 작품은 시연 전용이며 MIT 라이선스 대상이 아닙니다.

[Mira ZIP](https://github.com/lennyy1116-a11y/OnePicLive/releases/latest/download/OnePicLive-Mira.zip) · [Developer notes](docs/DEVELOPMENT.md) · [MIT](LICENSE) · [Notices](THIRD_PARTY.md)
