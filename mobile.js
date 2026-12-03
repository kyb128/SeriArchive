document.addEventListener("DOMContentLoaded", () => {

  const menuButton =
    document.getElementById("mobileMenuButton");

  const sidebar =
    document.getElementById("mainSidebar");

  const overlay =
    document.getElementById("mobileOverlay");

  const mobileScreen =
    window.matchMedia("(max-width: 767px)");

  if (!menuButton || !sidebar || !overlay) {
    return;
  }


  // 모바일 메뉴 열기

  function openMenu() {

    if (!mobileScreen.matches) return;

    document.body.classList.add(
      "mobile-menu-open"
    );

    menuButton.setAttribute(
      "aria-expanded", "true"
    );

    menuButton.setAttribute(
      "aria-label", "메뉴 닫기"
    );

    const activeMenu =
      sidebar.querySelector(".menu-item.active");

    if (activeMenu) {
      activeMenu.focus({ preventScroll: true });
    }

  }


  // 모바일 메뉴 닫기

  function closeMenu(restoreFocus = false) {

    const wasOpen =
      document.body.classList.contains(
        "mobile-menu-open"
      );

    document.body.classList.remove(
      "mobile-menu-open"
    );

    menuButton.setAttribute(
      "aria-expanded", "false"
    );

    menuButton.setAttribute(
      "aria-label", "메뉴 열기"
    );

    if (
      wasOpen &&
      restoreFocus &&
      mobileScreen.matches
    ) {
      menuButton.focus({ preventScroll: true });
    }

  }


  // 햄버거 버튼 클릭

  menuButton.addEventListener("click", () => {

    const isOpen =
      document.body.classList.contains(
        "mobile-menu-open"
      );

    if (isOpen) {
      closeMenu(true);
    } else {
      openMenu();
    }

  });


  // 바깥 영역 클릭 시 닫기

  overlay.addEventListener("click", () => {
    closeMenu(true);
  });


  // 메뉴 선택 시 자동으로 닫기

  sidebar.querySelectorAll(".menu-item")
    .forEach(item => {

      item.addEventListener("click", () => {

        if (mobileScreen.matches) {
          closeMenu(true);
        }

      });

    });


  // ESC 키를 누르면 닫기

  document.addEventListener("keydown", event => {

    if (event.key === "Escape") {
      closeMenu(true);
    }

  });


  // PC 화면으로 전환 시 메뉴 상태 초기화

  mobileScreen.addEventListener("change", () => {
    closeMenu();
  });


  // 초기 상태

  closeMenu();

});