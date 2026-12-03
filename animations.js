document.addEventListener("DOMContentLoaded", () => {

  /* ========================================
     1. 최초 접속 로딩 화면
  ======================================== */

  const siteLoader =
    document.getElementById("siteLoader");

  if (siteLoader) {

    siteLoader.hidden = false;

    let loaderClosed = false;

    function hideSiteLoader() {

      if (loaderClosed) return;

      loaderClosed = true;

      siteLoader.classList.add("is-hidden");

      setTimeout(() => {
        siteLoader.hidden = true;
      }, 350);

    }

    // 사이트 기본 리소스 로딩 완료

    if (document.readyState === "complete") {

      hideSiteLoader();

    } else {

      window.addEventListener(
        "load",
        hideSiteLoader,
        { once: true }
      );

    }

    // 로딩 화면이 계속 남는 현상 방지

    setTimeout(hideSiteLoader, 3000);

  }


  /* ========================================
     2. 데이터 조회 로딩 문구 감지
  ======================================== */

  const loadingPattern =
    /불러오는\s*중|조회\s*중|로딩\s*중|처리\s*중|저장\s*중|로그인\s*중|loading/i;

  const messageIds = [

    "loginMessage",
    "matchMessage",
    "manageMatchMessage",
    "playerManageMessage",

    "opponentMessage",
    "opponentDetailMessage",

    "teammateMessage",
    "teammateDetailMessage",

    "statisticsMessage"

  ];

  function updateLoadingState(element) {

    const text = element.textContent.trim();

    element.classList.toggle(
      "is-loading",
      loadingPattern.test(text)
    );

  }

  messageIds.forEach(id => {

    const element =
      document.getElementById(id);

    if (!element) return;

    updateLoadingState(element);

    const observer =
      new MutationObserver(() => {

        updateLoadingState(element);

      });

    observer.observe(element, {
      childList: true,
      characterData: true,
      subtree: true
    });

  });


  /* ========================================
     3. 테이블 로딩 문구 감지
  ======================================== */

  const tableIds = [

    "recordTableBody",
    "opponentTableBody",
    "opponentHistoryBody",

    "teammateTableBody",
    "teammateHistoryBody",

    "playerTableBody"

  ];

  tableIds.forEach(id => {

    const tableBody =
      document.getElementById(id);

    if (!tableBody) return;

    function updateTableLoading() {

      tableBody
        .querySelectorAll("td[colspan]")
        .forEach(cell => {

          updateLoadingState(cell);

        });

    }

    updateTableLoading();

    const observer =
      new MutationObserver(updateTableLoading);

    observer.observe(tableBody, {
      childList: true,
      characterData: true,
      subtree: true
    });

  });


  /* ========================================
     4. 새로고침 버튼 아이콘 추가
  ======================================== */

  const refreshButtonIds = [

    "refreshStatistics",
    "refreshOpponents",
    "refreshTeammates",
    "refreshManageMatches",
    "refreshPlayers"

  ];

  refreshButtonIds.forEach(id => {

    const button =
      document.getElementById(id);

    if (!button) return;

    // 기존 아이콘이 없는 경우 추가

    if (
      !button.querySelector("svg") &&
      !button.querySelector("[data-lucide]")
    ) {

      const icon =
        document.createElement("i");

      icon.setAttribute(
        "data-lucide",
        "refresh-cw"
      );

      icon.setAttribute(
        "aria-hidden",
        "true"
      );

      button.prepend(icon);

    }

    button.classList.add(
      "animated-refresh-button"
    );

    button.addEventListener("click", () => {

      const icon =
        button.querySelector("svg");

      if (!icon) return;

      icon.classList.remove(
        "refresh-icon-spinning"
      );

      // 애니메이션 재실행

      void icon.getBoundingClientRect();

      icon.classList.add(
        "refresh-icon-spinning"
      );

    });

  });


  // 새로 추가된 Lucide 아이콘 변환

  if (window.lucide) {

    window.lucide.createIcons();

  }

});