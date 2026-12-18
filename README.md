# 🎄 2026 정보 시간 · 우리 반 편지 트리

1년 동안의 정보 시간을 돌아보며 학생들이 선생님께 연말 편지를 쓰는 사이트예요.
편지를 보내면 우리 반 트리에 **닉네임이 적힌 오너먼트**가 하나씩 달립니다.

GitHub Pages(사이트) + Firebase Firestore(저장)로 동작해요.
`firebase-config.js`를 설정하기 전에는 **체험 모드**(이 기기에만 저장)로 바로 써 볼 수 있어요.
`index.html`을 더블클릭해서 열어도 동작해요.

## 화면 구성

| 화면 | 주소 | 하는 일 |
|---|---|---|
| 반 고르기 | `/#/` | 1~8반 카드, 반마다 달린 오너먼트 수 |
| 반 트리 (학생) | `/#/class/3` | 큰 트리에 닉네임 오너먼트가 실시간으로 달림 · 내가 단 오너먼트는 반짝임 |
| 편지 쓰기 | `/#/write/3` | 닉네임(트리 표시) · 이름(가려짐) · 오너먼트 9종 · 최대 500자 편지지 · 주제 버튼 |
| 선생님 화면 | `/#/teacher` | 구글 로그인 → 8개 반 트리 한눈에 보기, 반별 탭 |
| 선생님 반 트리 | `/#/teacher/3` | 오너먼트 클릭 → 편지 열기 · ← → 키로 다음 편지 · 읽은 편지 ✓ 표시 · 삭제 · CSV 내려받기 |

- **로그인 없이** 학생이 자기 이름과 닉네임을 적어서 보내요.
- 트리에는 **닉네임만** 보이고, 편지 내용과 실제 이름은 **선생님만** 볼 수 있어요.
- 편지를 열면 이름은 맨 아래 **From.** 옆 네모 상자에 가려져 있고, **클릭하면** 보여요. (다시 누르면 다시 가려져요)
- 편지 주제 버튼: 가장 재밌었던 활동 / 기억에 남는 활동 / 아쉬웠던 점 / 감사한 점 / 죄송한 점 / 내년에 해 보고 싶은 것 → 누르면 편지에 소제목이 들어가요. (`app.js` 위쪽 `PROMPTS`에서 바꿀 수 있어요)
- 작성 중인 편지는 그 기기에 자동 임시 저장돼요.

## 설정 방법

### 1. Firebase
1. [console.firebase.google.com](https://console.firebase.google.com)에서 **프로젝트 추가**
   (동아리 기록 사이트와 **다른 새 프로젝트**를 권장해요. 규칙 파일이 프로젝트 전체에 적용되기 때문이에요.)
2. **빌드 → Firestore Database → 데이터베이스 만들기**: 위치 `asia-northeast3 (서울)`, **프로덕션 모드**
3. **규칙** 탭에 `firestore.rules` 내용 전체를 붙여넣고, `teacher@example.com`을 선생님 구글 이메일로 바꾼 뒤 **게시**
4. **빌드 → Authentication → 시작하기 → Google** 사용 설정
5. **Authentication → 설정 → 승인된 도메인**에 `techsegu25.github.io` 추가
6. **프로젝트 설정(⚙️) → 내 앱 → 웹(</>)** 앱 등록 → 나오는 `firebaseConfig` 값을 복사

### 2. GitHub
1. 저장소에서 `firebase-config.js`를 열고 ✏️(편집) → `{ }` 안의 값을 복사한 값으로 바꾸고 **Commit**
   (콘솔 코드의 `import ...` 줄은 넣지 마세요.)
2. **Settings → Pages → Branch: `main` / `(root)` → Save**
3. 1~2분 뒤 `https://techsegu25.github.io/infor_26_letter/` 접속
   - 학생용: `https://techsegu25.github.io/infor_26_letter/#/class/3` 처럼 반 주소를 바로 나눠 줘도 돼요.

## 데이터 구조

```
ornaments/{id}  { classNo, nickname, ornament, createdAt }              ← 누구나 읽기 (트리 표시)
letters/{id}    { classNo, name, nickname, ornament, content, createdAt } ← 선생님만 읽기·삭제
```
학생이 보내면 두 문서가 같은 id로 한꺼번에 저장되고, 규칙이 글자 수(이름 20자·닉네임 8자·편지 500자)와 반(1~8)을 검사해요.

## 보안 메모
- `firebase-config.js`의 apiKey는 공개돼도 괜찮은 값이에요. 데이터 보호는 Firestore 규칙이 담당합니다.
- 학생 이름과 편지 내용은 규칙에 등록한 교사 계정으로만 읽을 수 있어요.
- 로그인이 없어서 누구나 편지를 보낼 수 있어요. 장난 편지는 선생님 화면에서 삭제하세요.
- 편지는 보낸 뒤 학생이 고칠 수 없어요. 고쳐야 하면 선생님이 삭제 후 다시 쓰게 해 주세요.

## 파일
- `index.html` · `style.css` — 화면
- `app.js` — 화면 흐름 (반 수 `CLASSES`, 편지 주제 `PROMPTS`, 받는 사람 `TEACHER_TITLE` 수정 가능)
- `tree.js` — 트리·오너먼트 그림, 오너먼트 자리 계산
- `db.js` — Firebase / 체험 모드 저장
- `firestore.rules` — Firestore 보안 규칙
