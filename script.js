
document.addEventListener("DOMContentLoaded", () => {
  const menuItems = document.querySelectorAll(".menu-item");
  const pages = document.querySelectorAll(".page");
  const pageTitle = document.getElementById("pageTitle");

  menuItems.forEach((item) => {
    item.addEventListener("click", () => {
      const target = item.dataset.page;

      // 모든 메뉴의 선택 상태 초기화
      menuItems.forEach((menu) => {
        menu.classList.remove("active");
      });

      // 클릭한 메뉴 활성화
      item.classList.add("active");

      // 모든 화면 숨기기
      pages.forEach((page) => {
        page.classList.remove("active");
      });

      // 선택한 화면 표시
      const selectedPage = document.getElementById(target);

      if (selectedPage) {
        selectedPage.classList.add("active");
      }

      // 상단 제목 변경
      pageTitle.textContent = item.textContent.trim();
    });
  });
  // 오늘 날짜 표시
const todayDate = document.getElementById("todayDate");

function updateTodayDate() {
  const now = new Date();

  todayDate.textContent = new Intl.DateTimeFormat("ko-KR", {
    year: "numeric",
    month: "long",
    day: "numeric",
    weekday: "long"
  }).format(now);
}

updateTodayDate();
});
// =========================
// 관리자 로그인 기능
// =========================

document.addEventListener("DOMContentLoaded", () => {

  const loginForm = document.getElementById("loginForm");
  const adminLogin = document.getElementById("adminLogin");
  const adminDashboard = document.getElementById("adminDashboard");
  const loginMessage = document.getElementById("loginMessage");
  const loginButton = document.getElementById("loginButton");
  const logoutButton = document.getElementById("logoutButton");
  const adminAccount = document.getElementById("adminAccount");

  // 로그인 화면 표시
  function showLogin() {
    adminLogin.style.display = "flex";
    adminDashboard.style.display = "none";
    adminAccount.textContent = "";
  }

  // 관리자 화면 표시
  function showDashboard(user) {
    adminLogin.style.display = "none";
    adminDashboard.style.display = "block";

    adminAccount.textContent =
      "로그인 계정: seria";
  }

  // 관리자 권한 확인
  async function checkAdmin() {

    const { data: { session }, error: sessionError } =
      await db.auth.getSession();

    if (sessionError || !session) {
      showLogin();
      return false;
    }

    const { data, error } = await db.rpc("is_admin");

    if (error || data !== true) {

      await db.auth.signOut();

      showLogin();

      loginMessage.textContent =
        "관리자 권한이 없는 계정입니다.";

      return false;
    }

    showDashboard(session.user);
    return true;
  }

  // 로그인 버튼
  loginForm.addEventListener("submit", async (event) => {

    event.preventDefault();

    const username =
  document.getElementById("adminEmail").value.trim();

    const password =
      document.getElementById("adminPassword").value;

    loginMessage.textContent = "";
    loginButton.disabled = true;
    loginButton.textContent = "로그인 중...";

    try {

      const { data, error } =
  await db.functions.invoke("admin-login", {
    body: {
      username: username,
      password: password
    }
  });

if (
  error ||
  !data?.success ||
  !data?.access_token ||
  !data?.refresh_token
) {
  loginMessage.textContent =
    "로그인에 실패했습니다. 아이디와 비밀번호를 확인하세요.";
  return;
}

const { error: sessionError } =
  await db.auth.setSession({
    access_token: data.access_token,
    refresh_token: data.refresh_token
  });

if (sessionError) {
  loginMessage.textContent =
    "로그인 세션 설정에 실패했습니다.";
  return;
}

      await checkAdmin();

      document.getElementById("adminPassword").value = "";

    } catch (error) {

      loginMessage.textContent =
        "연결 오류가 발생했습니다.";

      console.error(error);

    } finally {

      loginButton.disabled = false;
      loginButton.textContent = "로그인";

    }

  });

  // 로그아웃 버튼
  logoutButton.addEventListener("click", async () => {

    const { error } = await db.auth.signOut();

    if (error) {
      alert("로그아웃에 실패했습니다.");
      return;
    }

    loginForm.reset();
    loginMessage.textContent = "";

    showLogin();

  });

  // 새로고침 시 로그인 상태 확인
  checkAdmin().catch((error) => {
    showLogin();
    console.error(error);
  });

  // 로그인 세션 종료 감지
  db.auth.onAuthStateChange((event) => {
    if (event === "SIGNED_OUT") {
      showLogin();
    }
  });

});
// =========================
// 경기 기록 등록 기능
// =========================

document.addEventListener("DOMContentLoaded", () => {

  const matchForm = document.getElementById("matchForm");
  let editingMatchId = null;
  const memberList = document.getElementById("memberList");
  const opponentList = document.getElementById("opponentList");
  const saveButton = document.getElementById("saveMatchButton");
  const matchMessage = document.getElementById("matchMessage");

  // 한국 기준 오늘 날짜
  function setToday() {

    document.getElementById("matchDate").value =
      new Intl.DateTimeFormat("en-CA", {
        timeZone: "Asia/Seoul",
        year: "numeric",
        month: "2-digit",
        day: "2-digit"
      }).format(new Date());

  }

  // 기존 선수 목록 불러오기
  async function loadPlayers() {

    const { data, error } = await db
      .from("players")
      .select("name")
      .order("name");

    if (error) {
      console.error(error);
      return;
    }

    const suggestions =
      document.getElementById("playerSuggestions");

    suggestions.replaceChildren();

    data.forEach(player => {

      const option = document.createElement("option");

      option.value = player.name;

      suggestions.appendChild(option);

    });

  }

  // 선수 입력칸 추가
  function addPlayerRow(container, placeholder, name = "") {

    const row = document.createElement("div");

    row.className = "player-row";

    const input = document.createElement("input");

    input.type = "text";
    input.placeholder = placeholder;
    input.value = name;
    input.setAttribute("list", "playerSuggestions");
    input.autocomplete = "off";

    const removeButton =
      document.createElement("button");

    removeButton.type = "button";
    removeButton.className = "remove-player-button";
    removeButton.textContent = "×";
    removeButton.setAttribute("aria-label", "선수 입력칸 삭제");

    removeButton.addEventListener("click", () => {

      if (container.children.length > 1) {
        row.remove();
      } else {
        input.value = "";
      }

    });

    row.appendChild(input);
    row.appendChild(removeButton);

    container.appendChild(row);

  }

  // 팀원 추가 버튼
  document.getElementById("addMember")
    .addEventListener("click", () => {

      addPlayerRow(
        memberList,
        "선수 검색 또는 직접 입력"
      );

    });

  // 맞밸 추가 버튼
  document.getElementById("addOpponent")
    .addEventListener("click", () => {

      addPlayerRow(
        opponentList,
        "맞밸 검색 또는 직접 입력"
      );

    });

  // 입력한 선수 이름 가져오기
  function getNames(container) {

    return [
      ...new Set(
        Array.from(container.querySelectorAll("input"))
          .map(input => input.value.trim())
          .filter(name => name !== "")
      )
    ];

  }

  // 입력 화면 초기화
  function resetMatchForm() {

    matchForm.reset();

    memberList.replaceChildren();
    opponentList.replaceChildren();

    addPlayerRow(
      memberList,
      "선수 검색 또는 직접 입력"
    );

    addPlayerRow(
      opponentList,
      "맞밸 검색 또는 직접 입력"
    );

    setToday();

  }

  // 경기 기록 저장
  matchForm.addEventListener("submit", async event => {

    event.preventDefault();

    matchMessage.textContent = "";
    matchMessage.style.color = "#C65D5D";

    const members = getNames(memberList);
    const opponents = getNames(opponentList);

    const teamCount =
      Number(document.getElementById("teamCount").value);

    const ranking =
      Number(document.getElementById("matchRanking").value);

    const ping =
      document.getElementById("matchPing").value;

    // 팀원 입력 확인
    if (members.length === 0) {

      matchMessage.textContent =
        "우리팀 멤버를 입력하세요.";

      return;

    }

    // 순위 확인
    if (ranking > teamCount) {

      matchMessage.textContent =
        "순위는 참여 팀 수보다 클 수 없습니다.";

      return;

    }

    // 우리팀과 맞밸 중복 확인
    if (members.some(name => opponents.includes(name))) {

      matchMessage.textContent =
        "우리팀과 맞밸에 동일한 선수가 있습니다.";

      return;

    }

    saveButton.disabled = true;
    saveButton.textContent = "저장 중...";

    try {

      const { data, error } = await db.rpc(
  editingMatchId === null
    ? "register_match"
    : "update_match",
  {
    ...(editingMatchId !== null
      ? { p_match_id: editingMatchId }
      : {}),

    p_match_date:
            document.getElementById("matchDate").value,

          p_match_type:
            document.getElementById("matchType").value,

          p_match_method:
            document.getElementById("matchMethod").value,

          p_result:
            document.querySelector(
              'input[name="matchResult"]:checked'
            ).value,

          p_team_count: teamCount,

          p_ranking: ranking,

          p_ping: ping ? Number(ping) : null,

          p_memo:
            document.getElementById("matchMemo").value.trim(),

          p_members: members,

          p_opponents: opponents
        }
      );

      if (error) {
        throw error;
      }

      const wasEditing = editingMatchId !== null;

finishMatchEdit();

matchMessage.style.color = "#32734A";

matchMessage.textContent =
  (wasEditing
    ? "경기 기록이 수정되었습니다!"
    : "경기 기록이 저장되었습니다!")
  + " (경기 번호: " + data + ")";;

      await loadPlayers();

    } catch (error) {

      console.error(error);

      matchMessage.textContent =
        "저장 실패: " + error.message;

    } finally {

      saveButton.disabled = false;

      saveButton.textContent =
  editingMatchId === null
    ? "경기 기록 저장"
    : "수정 내용 저장";

    }

  });
// =========================
// 관리자 경기 관리 기능
// =========================

let managedMatches = [];

const managePanel =
  document.getElementById("matchManagePanel");

const playerPanel =
  document.getElementById("playerManagePanel");

const manageList =
  document.getElementById("manageMatchList");

const manageMessage =
  document.getElementById("manageMatchMessage");

const manageSearch =
  document.getElementById("manageMatchSearch");

const formTitle =
  document.getElementById("matchFormTitle");

const cancelEditButton =
  document.getElementById("cancelMatchEdit");


// 관리자 하위 메뉴 전환

function showAdminTab(tab) {

  matchForm.style.display =
    tab === "register" ? "block" : "none";

  managePanel.style.display =
    tab === "manage" ? "block" : "none";

  playerPanel.style.display =
    tab === "players" ? "block" : "none";

  document.querySelectorAll(".admin-tab")
    .forEach(button => {

      button.classList.toggle(
        "active",
        button.dataset.adminTab === tab
      );

    });

  if (tab === "manage") {
    loadManagedMatches();
  }

}


// 수정 상태 종료

function finishMatchEdit() {

  editingMatchId = null;

  formTitle.textContent = "신규 경기 등록";

  cancelEditButton.style.display = "none";

  saveButton.textContent = "경기 기록 저장";

  resetMatchForm();

}


// 하위 메뉴 클릭

document.querySelectorAll(".admin-tab")
  .forEach(button => {

    button.addEventListener("click", () => {

      if (saveButton.disabled) return;

      if (editingMatchId !== null) {

        if (!confirm("수정 중인 내용을 취소하시겠습니까?")) {
          return;
        }

        finishMatchEdit();

      }

      matchMessage.textContent = "";

      showAdminTab(button.dataset.adminTab);

    });

  });


// 경기 목록 불러오기

async function loadManagedMatches() {

  manageMessage.textContent =
    "경기 기록을 불러오는 중입니다.";

  try {

    const matches = [];
    const pageSize = 200;
    let offset = 0;

    while (true) {

      const { data, error } = await db
        .from("matches")
        .select(`
          *,
          match_members (
            players (name)
          ),
          match_opponents (
            players (name)
          )
        `)
        .order("match_date", { ascending: false })
        .order("id", { ascending: false })
        .range(offset, offset + pageSize - 1);

      if (error) throw error;

      matches.push(...data);

      if (data.length < pageSize) break;

      offset += pageSize;

    }

    managedMatches = matches;

    renderManagedMatches();

  } catch (error) {

    console.error(error);

    manageMessage.textContent =
      "불러오기 실패: " + error.message;

  }

}


// 선수 이름 가져오기

function getManagedMembers(match) {

  return (match.match_members || [])
    .map(item => item.players?.name)
    .filter(Boolean);

}

function getManagedOpponents(match) {

  return (match.match_opponents || [])
    .map(item => item.players?.name)
    .filter(Boolean);

}


// 경기 관리 목록 표시

function renderManagedMatches() {

  const keyword =
    manageSearch.value.trim().toLowerCase();

  const filtered = managedMatches.filter(match => {

    const text = [
      match.id,
      match.match_date,
      match.match_type,
      match.match_method,
      match.result,
      match.memo || "",
      ...getManagedMembers(match),
      ...getManagedOpponents(match)
    ].join(" ").toLowerCase();

    return text.includes(keyword);

  });

  manageList.replaceChildren();

  manageMessage.textContent =
    "총 " + filtered.length + "경기";

  if (filtered.length === 0) {

    const empty = document.createElement("div");

    empty.className = "empty-state";

    empty.textContent = "경기 기록이 없습니다.";

    manageList.appendChild(empty);

    return;

  }

  filtered.forEach(match => {

    const card = document.createElement("div");

    card.className = "manage-match-card";

    const top = document.createElement("div");

    top.className = "manage-match-top";

    const date = document.createElement("span");

    date.className = "manage-match-date";

    date.textContent =
      "#" + match.id + " · " + match.match_date;

    const result = document.createElement("span");

    const resultClass = {
      "승": "win",
      "무": "draw",
      "패": "lose"
    };

    result.className =
      "match-result " + (resultClass[match.result] || "");

    result.textContent = match.result;

    top.append(date, result);

    const title = document.createElement("div");

    title.className = "manage-match-title";

    title.textContent =
      match.match_type + " · " + match.match_method;

    const ranking = document.createElement("div");

    ranking.className = "manage-match-detail";

    ranking.textContent =
      match.team_count + "팀 중 "
      + match.ranking + "위";

    const members = document.createElement("div");

    members.className = "manage-match-detail";

    members.textContent =
      "우리팀: " +
      (getManagedMembers(match).join(", ") || "-");

    const opponents = document.createElement("div");

    opponents.className = "manage-match-detail";

    opponents.textContent =
      "맞밸: " +
      (getManagedOpponents(match).join(", ") || "-");

    const actions = document.createElement("div");

    actions.className = "manage-match-actions";

    const editButton = document.createElement("button");

    editButton.type = "button";
    editButton.className = "edit-match-button";
    editButton.textContent = "수정";

    editButton.addEventListener("click", () => {

      startMatchEdit(match);

    });

    const deleteButton = document.createElement("button");

    deleteButton.type = "button";
    deleteButton.className = "delete-match-button";
    deleteButton.textContent = "삭제";

    deleteButton.addEventListener("click", () => {

      deleteManagedMatch(match, deleteButton);

    });

    actions.append(editButton, deleteButton);

    card.append(
      top,
      title,
      ranking,
      members,
      opponents,
      actions
    );

    manageList.appendChild(card);

  });

}


// 경기 수정 시작

function startMatchEdit(match) {

  editingMatchId = match.id;

  document.getElementById("matchDate").value =
    match.match_date;

  document.getElementById("matchType").value =
    match.match_type;

  document.getElementById("matchMethod").value =
    match.match_method;

  document.getElementById("teamCount").value =
    match.team_count;

  document.getElementById("matchRanking").value =
    match.ranking;

  document.getElementById("matchPing").value =
    match.ping ?? "";

  document.getElementById("matchMemo").value =
    match.memo ?? "";

  document.querySelectorAll(
    'input[name="matchResult"]'
  ).forEach(input => {

    input.checked = input.value === match.result;

  });

  memberList.replaceChildren();

  opponentList.replaceChildren();

  const members = getManagedMembers(match);

  const opponents = getManagedOpponents(match);

  (members.length ? members : [""])
    .forEach(name => {

      addPlayerRow(
        memberList,
        "선수 검색 또는 직접 입력",
        name
      );

    });

  (opponents.length ? opponents : [""])
    .forEach(name => {

      addPlayerRow(
        opponentList,
        "맞밸 검색 또는 직접 입력",
        name
      );

    });

  formTitle.textContent =
    "경기 기록 수정 #" + match.id;

  cancelEditButton.style.display = "block";

  saveButton.textContent = "수정 내용 저장";

  matchMessage.textContent = "";

  showAdminTab("register");

  matchForm.scrollIntoView({
    behavior: "smooth",
    block: "start"
  });

}


// 경기 삭제

async function deleteManagedMatch(match, button) {

  const confirmed = confirm(
    "경기 #" + match.id + "\n"
    + match.match_date + " "
    + match.match_type + "\n\n"
    + "정말 삭제하시겠습니까?\n"
    + "삭제된 기록은 복구할 수 없습니다."
  );

  if (!confirmed) return;

  button.disabled = true;
  button.textContent = "삭제 중...";

  try {

    const { error } = await db.rpc(
      "delete_match",
      {
        p_match_id: match.id
      }
    );

    if (error) throw error;

    await loadManagedMatches();

  } catch (error) {

    console.error(error);

    alert("삭제 실패: " + error.message);

  } finally {

    button.disabled = false;
    button.textContent = "삭제";

  }

}


// 수정 취소

cancelEditButton.addEventListener("click", () => {

  if (saveButton.disabled) return;

  if (!confirm("경기 수정을 취소하시겠습니까?")) {
    return;
  }

  finishMatchEdit();

  matchMessage.textContent = "";

  showAdminTab("manage");

});


// 검색 기능

manageSearch.addEventListener(
  "input",
  renderManagedMatches
);


// 새로고침 버튼

document.getElementById("refreshManageMatches")
  .addEventListener("click", loadManagedMatches);


// 로그아웃 시 수정 상태 초기화

db.auth.onAuthStateChange(event => {

  if (event === "SIGNED_OUT") {

    finishMatchEdit();

    matchMessage.textContent = "";

    managedMatches = [];

    manageList.replaceChildren();

    showAdminTab("register");

  }

});
// 선수 관리에서 명단 변경 시 자동완성 갱신

document.addEventListener(
  "playersChanged",
  loadPlayers
);

  // 초기 실행
  resetMatchForm();
  loadPlayers();

});
// =========================
// 전적 기록 페이지
// =========================

document.addEventListener("DOMContentLoaded", () => {

  let allMatches = [];

  const tableBody =
    document.getElementById("recordTableBody");

  const search =
    document.getElementById("recordSearch");

  const filterType =
    document.getElementById("filterType");

  const filterMethod =
    document.getElementById("filterMethod");

  const filterResult =
    document.getElementById("filterResult");

  // 전체 경기 데이터 불러오기
  async function loadMatches() {

    try {

      const matches = [];
      const pageSize = 200;
      let offset = 0;

      while (true) {

        const { data, error } = await db
          .from("matches")
          .select(`
            *,
            match_members (
              players (name)
            ),
            match_opponents (
              players (name)
            )
          `)
          .order("match_date", { ascending: false })
          .order("id", { ascending: false })
          .range(offset, offset + pageSize - 1);

        if (error) throw error;

        matches.push(...data);

        if (data.length < pageSize) break;

        offset += pageSize;

      }

      allMatches = matches;

      updateStatistics();
      applyFilters();

    } catch (error) {

      console.error(error);

      showTableMessage(
        "경기 기록을 불러오지 못했습니다."
      );

    }

  }

  // 전체 선수 수 불러오기
  async function loadPlayerCount() {

    const { count, error } = await db
      .from("players")
      .select("*", {
        count: "exact",
        head: true
      });

    if (error) {
      console.error(error);
      document.getElementById("totalPlayers")
        .textContent = "-";
      return;
    }

    document.getElementById("totalPlayers")
      .textContent = count ?? 0;

  }

  // 전체 경기 통계 계산
  function updateStatistics() {

    const total = allMatches.length;

    const wins = allMatches.filter(
      match => match.result === "승"
    ).length;

    const draws = allMatches.filter(
      match => match.result === "무"
    ).length;

    const losses = allMatches.filter(
      match => match.result === "패"
    ).length;

    const winRate = total > 0
      ? (wins / total * 100).toFixed(1)
      : "0";

    document.getElementById("totalGames")
      .textContent = total;

    document.getElementById("totalWins")
      .textContent = wins;

    document.getElementById("totalDraws")
      .textContent = draws;

    document.getElementById("totalLosses")
      .textContent = losses;

    document.getElementById("totalWinRate")
      .textContent = winRate + "%";

  }

  // 우리팀 선수 이름 가져오기
  function getMembers(match) {

    return (match.match_members || [])
      .map(member => member.players?.name)
      .filter(Boolean);

  }

  // 맞밸 선수 이름 가져오기
  function getOpponents(match) {

    return (match.match_opponents || [])
      .map(member => member.players?.name)
      .filter(Boolean);

  }

  // 일반 표 셀 만들기
  function addCell(row, value) {

    const cell = document.createElement("td");

    cell.textContent = value ?? "-";

    row.appendChild(cell);

    return cell;

  }

  // 선수 이름 태그 만들기
  function addPlayerCell(row, names, opponent = false) {

    const cell = document.createElement("td");

    if (names.length === 0) {

      cell.textContent = "-";

    } else {

      names.forEach(name => {

        const tag = document.createElement("span");

        tag.className = opponent
          ? "player-tag opponent-tag"
          : "player-tag";

        tag.textContent = name;

        cell.appendChild(tag);

      });

    }

    row.appendChild(cell);

  }

  // 경기 결과 표시
  function addResultCell(row, result) {

    const cell = document.createElement("td");

    const badge = document.createElement("span");

    const resultClass = {
      "승": "win",
      "무": "draw",
      "패": "lose"
    };

    badge.className =
      "match-result " + (resultClass[result] || "");

    badge.textContent = result;

    cell.appendChild(badge);

    row.appendChild(cell);

  }

  // 빈 화면 또는 오류 메시지
  function showTableMessage(message) {

    tableBody.replaceChildren();

    const row = document.createElement("tr");

    const cell = document.createElement("td");

    cell.colSpan = 11;
    cell.className = "empty";
    cell.textContent = message;

    row.appendChild(cell);
    tableBody.appendChild(row);

  }

  // 경기 기록 표 출력
  function renderMatches(matches) {

    tableBody.replaceChildren();

    document.getElementById("recordCount")
      .textContent = "총 " + matches.length + "경기";

    if (matches.length === 0) {

      showTableMessage(
        "조건에 맞는 경기 기록이 없습니다."
      );

      return;

    }

    matches.forEach(match => {

      const row = document.createElement("tr");

      addCell(row, match.id);

      addCell(row, match.match_date);

      addCell(row, match.match_type);

      addCell(row, match.match_method);

      addResultCell(row, match.result);

      addCell(row, match.ranking + "위");

      addCell(row, match.team_count + "팀");

      addPlayerCell(
        row,
        getMembers(match)
      );

      addPlayerCell(
        row,
        getOpponents(match),
        true
      );

      addCell(
        row,
        match.ping ? match.ping + "번핑" : "-"
      );

      addCell(row, match.memo || "-");

      tableBody.appendChild(row);

    });

  }

  // 검색 및 필터 적용
  function applyFilters() {

    const keyword =
      search.value.trim().toLowerCase();

    const filtered = allMatches.filter(match => {

      const searchableText = [

        match.id,
        match.match_date,
        match.match_type,
        match.match_method,
        match.result,
        match.memo || "",

        ...getMembers(match),

        ...getOpponents(match)

      ].join(" ").toLowerCase();

      const keywordMatch =
        searchableText.includes(keyword);

      const typeMatch =
        !filterType.value ||
        match.match_type === filterType.value;

      const methodMatch =
        !filterMethod.value ||
        match.match_method === filterMethod.value;

      const resultMatch =
        !filterResult.value ||
        match.result === filterResult.value;

      return keywordMatch &&
        typeMatch &&
        methodMatch &&
        resultMatch;

    });

    renderMatches(filtered);

  }

  // 검색 및 필터 이벤트
  search.addEventListener("input", applyFilters);

  filterType.addEventListener(
    "change", applyFilters
  );

  filterMethod.addEventListener(
    "change", applyFilters
  );

  filterResult.addEventListener(
    "change", applyFilters
  );

  // 필터 초기화
  document.getElementById("resetFilters")
    .addEventListener("click", () => {

      search.value = "";
      filterType.value = "";
      filterMethod.value = "";
      filterResult.value = "";

      applyFilters();

    });

  // 전적 기록 메뉴 클릭 시 최신 데이터 조회
  document.querySelector(
    '.menu-item[data-page="records"]'
  ).addEventListener("click", () => {

    loadMatches();
    loadPlayerCount();

  });

  // 최초 실행
  loadMatches();
  loadPlayerCount();

});