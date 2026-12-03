// =========================
// 선수 관리 기능
// =========================

document.addEventListener("DOMContentLoaded", () => {

  let allPlayers = [];
  let busy = false;

  const tableBody =
    document.getElementById("playerTableBody");

  const search =
    document.getElementById("playerSearch");

  const message =
    document.getElementById("playerManageMessage");

  const registerForm =
    document.getElementById("playerRegisterForm");

  const nameInput =
    document.getElementById("newPlayerName");

  const registerButton =
    document.getElementById("registerPlayerButton");


  // 메시지 표시

  function showMessage(text, isError = false) {

    message.textContent = text;

    message.style.color = isError
      ? "#A14B4B"
      : "#32734A";

  }


  // 작업 중 중복 실행 방지

  function setBusy(value) {

    busy = value;

    registerButton.disabled = value;

    document.getElementById("refreshPlayers")
      .disabled = value;

    renderPlayers();

  }


  // 선수 목록 불러오기

  async function loadPlayerStats() {

    const players = [];
    const pageSize = 200;
    let offset = 0;

    while (true) {

      const { data, error } = await db
        .rpc("get_player_stats")
        .order("player_name")
        .order("player_id")
        .range(offset, offset + pageSize - 1);

      if (error) throw error;

      players.push(...data);

      if (data.length < pageSize) break;

      offset += pageSize;

    }

    allPlayers = players;

    updatePlayerStatistics();

    renderPlayers();

  }


  // 선수 통계 계산

  function updatePlayerStatistics() {

    const total = allPlayers.length;

    const active = allPlayers.filter(
      player => Number(player.total_count) > 0
    ).length;

    document.getElementById("playerTotalCount")
      .textContent = total;

    document.getElementById("playerActiveCount")
      .textContent = active;

    document.getElementById("playerInactiveCount")
      .textContent = total - active;

  }


  // 일반 표 셀 생성

  function addCell(row, value, className = "") {

    const cell = document.createElement("td");

    cell.textContent = value;

    if (className) {
      cell.className = className;
    }

    row.appendChild(cell);

  }


  // 선수 목록 표시

  function renderPlayers() {

    const keyword =
      search.value.trim().toLowerCase();

    const filtered = allPlayers.filter(player =>

      player.player_name
        .toLowerCase()
        .includes(keyword)

    );

    tableBody.replaceChildren();

    document.getElementById("playerListCount")
      .textContent = "총 " + filtered.length + "명";

    if (filtered.length === 0) {

      const row = document.createElement("tr");

      const cell = document.createElement("td");

      cell.colSpan = 6;

      cell.textContent = "등록된 선수가 없습니다.";

      row.appendChild(cell);

      tableBody.appendChild(row);

      return;

    }

    filtered.forEach(player => {

      const row = document.createElement("tr");

      addCell(row, player.player_id);

      addCell(
        row,
        player.player_name,
        "player-name-cell"
      );

      addCell(row, player.member_count + "회");

      addCell(row, player.opponent_count + "회");

      addCell(row, player.total_count + "회");

      const actionCell =
        document.createElement("td");

      const actions =
        document.createElement("div");

      actions.className = "player-action-buttons";


      // 이름 변경 버튼

      const renameButton =
        document.createElement("button");

      renameButton.type = "button";

      renameButton.className =
        "rename-player-button";

      renameButton.textContent = "이름 변경";

      renameButton.disabled = busy;

      renameButton.addEventListener("click", () => {

        renamePlayer(player);

      });


      // 삭제 버튼

      const deleteButton =
        document.createElement("button");

      deleteButton.type = "button";

      deleteButton.className =
        "delete-player-button";

      const hasRecords =
        Number(player.total_count) > 0;

      deleteButton.textContent = hasRecords
        ? "🔒 삭제 불가"
        : "삭제";

      deleteButton.disabled = hasRecords || busy;

      deleteButton.addEventListener("click", () => {

        deletePlayer(player);

      });

      actions.append(renameButton, deleteButton);

      actionCell.appendChild(actions);

      row.appendChild(actionCell);

      tableBody.appendChild(row);

    });

  }


  // 변경된 선수 목록 갱신

  async function refreshAfterChange() {

    await loadPlayerStats();

    document.dispatchEvent(
      new Event("playersChanged")
    );

  }


  // 신규 선수 등록

  registerForm.addEventListener("submit", async event => {

    event.preventDefault();

    if (busy) return;

    const name = nameInput.value.trim();

    if (!name) {

      showMessage("선수 이름을 입력하세요.", true);

      return;

    }

    setBusy(true);

    try {

      const { error } = await db.rpc(
        "register_player",
        {
          p_name: name
        }
      );

      if (error) throw error;

      nameInput.value = "";

      showMessage(name + " 선수가 등록되었습니다.");

      try {
        await refreshAfterChange();
      } catch (error) {
        showMessage(
          "등록은 완료됐지만 목록 갱신에 실패했습니다.",
          true
        );
      }

    } catch (error) {

      console.error(error);

      showMessage(
        "등록 실패: " + error.message,
        true
      );

    } finally {

      setBusy(false);

    }

  });


  // 선수 이름 변경

  async function renamePlayer(player) {

    if (busy) return;

    const input = prompt(
      "변경할 선수 이름을 입력하세요.",
      player.player_name
    );

    if (input === null) return;

    const name = input.trim();

    if (!name) {

      showMessage("선수 이름을 입력하세요.", true);

      return;

    }

    if (name === player.player_name) return;

    if (!confirm(
      player.player_name + " → " + name
      + "\n\n선수 이름을 변경하시겠습니까?"
      + "\n기존 경기 기록에도 반영됩니다."
    )) return;

    setBusy(true);

    try {

      const { error } = await db.rpc(
        "rename_player",
        {
          p_player_id: player.player_id,
          p_name: name
        }
      );

      if (error) throw error;

      showMessage("선수 이름이 변경되었습니다.");

      try {
        await refreshAfterChange();
      } catch (error) {
        showMessage(
          "변경은 완료됐지만 목록 갱신에 실패했습니다.",
          true
        );
      }

    } catch (error) {

      console.error(error);

      showMessage(
        "이름 변경 실패: " + error.message,
        true
      );

    } finally {

      setBusy(false);

    }

  }


  // 선수 삭제

  async function deletePlayer(player) {

    if (busy) return;

    if (Number(player.total_count) > 0) {

      showMessage(
        "경기 기록이 있는 선수는 삭제할 수 없습니다.",
        true
      );

      return;

    }

    if (!confirm(
      player.player_name
      + " 선수를 삭제하시겠습니까?"
    )) return;

    setBusy(true);

    try {

      const { error } = await db.rpc(
        "delete_player",
        {
          p_player_id: player.player_id
        }
      );

      if (error) throw error;

      showMessage(
        player.player_name + " 선수가 삭제되었습니다."
      );

      try {
        await refreshAfterChange();
      } catch (error) {
        showMessage(
          "삭제는 완료됐지만 목록 갱신에 실패했습니다.",
          true
        );
      }

    } catch (error) {

      console.error(error);

      showMessage(
        "삭제 실패: " + error.message,
        true
      );

    } finally {

      setBusy(false);

    }

  }


  // 목록 새로고침

  async function refreshPlayers() {

    if (busy) return;

    setBusy(true);

    showMessage("선수 목록을 불러오는 중입니다.");

    try {

      await loadPlayerStats();

      showMessage("");

    } catch (error) {

      console.error(error);

      showMessage(
        "불러오기 실패: " + error.message,
        true
      );

    } finally {

      setBusy(false);

    }

  }


  // 선수 검색

  search.addEventListener(
    "input",
    renderPlayers
  );


  // 새로고침 버튼

  document.getElementById("refreshPlayers")
    .addEventListener("click", refreshPlayers);


  // 선수 관리 메뉴 클릭

  document.querySelector(
    '.admin-tab[data-admin-tab="players"]'
  ).addEventListener("click", () => {

    if (
      document.getElementById("playerManagePanel")
        .style.display === "block"
    ) {
      refreshPlayers();
    }

  });


  // 로그아웃 시 화면 초기화

  db.auth.onAuthStateChange(event => {

    if (event === "SIGNED_OUT") {

      allPlayers = [];

      search.value = "";

      nameInput.value = "";

      showMessage("");

      updatePlayerStatistics();

      renderPlayers();

    }

  });

});