# 디안단테9 (`theandante9.com`) 쇼핑몰 리뉴얼 · SEO/GEO · 자동 홍보 운영 가이드

> 최종 업데이트: 2026-12-24  
> 대상 쇼핑몰: `https://theandante9.com/` (`우든_복사재미` · 카페24 Easy 반응형 대표 디자인)  
> 공식 블로그: `https://theandante9.blogspot.com/`  
> 공식 SNS: 인스타그램 / 스레드 `@theandante9`

---

## 1. 카페24 디자인 리뉴얼 (`우든_복사재미`)

- **상단 1줄 Sticky 헤더 & 자동조절 검색창 (`/layout/basic/header.html`, `layout.js`, `add_layout.css`)**
  - PC: `THE ANDANTE9` 텍스트 로고 (`Bebas Neue` 웹폰트) + `BRANDS`(블랙 필 · 9개 브랜드 드롭다운) · `ITEMS`(아웃라인 필 · 16개 품목 드롭다운) · `NEW` · `BEST` · `SALE` + 가용 공간 자동조절 검색창
  - 모바일(`390px`): 1줄 헤더(`[햄버거] THE ANDANTE9 [검색창] [아이콘]`) + 2줄 5개 메뉴 + `BRANDS ▾` / `ITEMS ▾` 터치 시 2열 드롭다운 패널 + 카테고리 상세페이지 내 PC 동일 서브분류 칩 노출
- **메인 진열 4개 분류 동적 연동 (`/index.html`)**
  - `1번 NEW` (30일 자동진열) → `4번 MD PICK` (가로 롤링 슬라이더) → `2번 BEST ITEMS` → `3번 SALE`
  - 모든 섹션 제목에 카페24 동적 변수 `{$category_title_text}` 적용 (관리자 분류명 변경 시 자동 반영)
  - 상단 3슬라이드 롤링 히어로 배너 (3번 슬라이드: 항공특송 7~12일 최대 14일 · 전상품 관부가세 포함 안내)
- **상품 목록·상세·게시판 모던화**
  - 목록: `1:1` 라운딩 썸네일, 테두리 없는 플랫 네모 컬러칩, 좌상단 반투명 `NEW` 배지(30일 `NEW` 섹션 및 최근 신상품 전용), 우상단 반투명 레드 세일 `%` 배지, 품절 상품 딤·`SOLD OUT · 품절` 중앙 배지
  - 상세(`/product/detail.html`): 블랙 `바로구매(BUY IT NOW)` + 화이트 `CART`/`WISH LIST`, `개인통관부호번호[필수]` 줄바꿈 방지, `#tabProduct` 스크롤 고정 해제, 옵션 이미지 클릭 시 아이폰·카톡 인앱브라우저 호환 화이트 팝업(`×` 닫기)
  - 이용안내(`/shopinfo/guide.html`): 상단 해외직구 6단계 배송흐름표(배송조회 불가/가능) · 전상품 관부가세 포함 · 항공특송 평균 7~12일(최대 14일) · 반품 편도 20,000원 / 교환 왕복 40,000원 · 주의사항 4종 반영
  - 하단 푸터: 여백 축소(PC `343px`), 이메일 숨김, 전화번호 `tel:` 링크, 카카오톡 버튼(`TALK`) 우측 퀵버튼 세로 일렬 정렬

---

## 2. 상품 데이터 · 검색 · SEO/GEO 최적화

- **개인통관부호번호(13자리 필수) 적용**: 초기 핵심 가방 구간 및 메인 진열 판매 상품 누락 69건 일괄 보완 완료
- **검색 정렬**: `[상품 목록 화면 설정]`에서 `검색페이지 품절상품진열` → `품절상품 맨 뒤로` 설정 완료
- **SEO & GEO 최신화**:
  - `sitemap.xml` (구글 서치 콘솔 & 네이버 서치어드바이저 등록)
  - `[검색엔진 최적화(SEO)]` 타이틀/설명/키워드 및 `/llms.txt` (GEO)를 `디안단테9 · 단톤(DANTON) · 반스(Vans) · 전상품 관부가세 포함 · 항공특송 7~12일` 기준으로 최신화
- **구글 판매자 센터 (GMC `theandante9`, ID `755635636`)**:
  - 반품 정책(`By mail`, 14일, `https://theandante9.com/shopinfo/guide.html`, `KRW 20,000`, 3일 환불) 저장 및 피드 언어 `한국어` 변경 후 재심사(`검토 요청`) 제출 완료

---

## 3. 무인 자동 홍보 파이프라인 (Track 1 ~ 3)

### ① Track 3: 구글 블로그 (`theandante9.blogspot.com`) — **2단계 검수 후 발행 (토큰 0원)**
- 위치: `05-Flow-Automation-Studio/theandante9-promo/` (`collector.py`, `post_builder.py`, `blogger_publish.py`, `run_blogger.bat`)
- 방식 (2-Stage Review Gate): `theandante9.com` 판매 중 상품(품절 제외) 수집 → `drafts/` 로컬 초안 생성 및 Blogger API v3 **임시저장(`--draft --upload-draft`, `isDraft=True`)** 적재 → 대표님 검수·수정 후 최종 공개 발행 (`--publish-file` 또는 Blogger 관리자 발행, `published_history.json` 중복 방지)
- 스케줄러: Windows 작업 스케줄러 **`TheAndante9_Blogger_Auto`** (매주 **월 · 수 · 금 오전 10:00**, `StartWhenAvailable: True` — PC가 꺼져 있어 놓친 경우 켜자마자 **임시저장 초안만** 자동 생성)
- 1호 발행 글: `https://theandante9.blogspot.com/2026/12/danton-3-9.html`

### ② Track 2: 인스타그램 · 스레드 (`@theandante9`) — **연결 대기**
- `@theandante9` 인스타 프로페셔널 + 스레드 + `theandante9` 페이스북 페이지 통합 연결 완료 (`계정 상태` 3항목 모두 정상)
- Meta 개발자 24시간 SMS 쿨타임 해제 후 `developers.facebook.com` 또는 Zapier를 통해 큐레이션 자동 포스팅 연결 예정

## 4. 카페24 스킨·메인 진열 편집 절대 수칙 (반복 오류 영구 방지)
- **메인 진열 모듈 번호 1:1 매핑 필수**: `index.html` 편집 시 `#sec-new`(`_1` NEW), `#sec-best`(`_2` BEST ITEMS), `#sec-sale`(`_3` SALE), `#sec-mdpick`(`_4` MD PICK)의 `module="product_listmain_X"` 및 `product_listmore_X` 번호가 중복(`_1` 통일)되지 않도록 반드시 확인합니다.
- **HTML 수정하기 전용**: `skin46`(`우든_복사재미`)은 커스텀 HTML 스킨이므로 스마트디자인 Easy가 아닌 **HTML 수정하기**로만 편집합니다.
- **완료 전 라이브 4섹션 실측 검증**: 저장 및 `[사이트캐시 삭제]` 후 `theandante9.com` 실제 HTML에서 4개 섹션의 제목·상품명이 서로 다르게 출력되는지 확인한 뒤 완료합니다.
- **보안 로그인 원칙 (부운영자 `.env` 분리)**: 대표 계정은 사용하지 않으며, 권한이 제한된 부운영자(`anti01`) 계정만 `.gitignore` 처리된 로컬 `.env`에 분리 저장해 스크립트가 환경변수로 읽어 자동 로그인합니다(코드 내 비밀번호 하드코딩 금지).
