// =========================
// 같은팀 전적 분석 기능
// =========================

document.addEventListener("DOMContentLoaded", () => {

  const page = document.getElementById("teammates");

  if (!page) return;

  let allTeammates = [];
  let selectedPlayerId = null;
  let statsRequestId = 0;
  let detailRequestId = 0;

  const $ = id => document.getElementById(id);

  const search = $("teammateSearch");
  const typeFilter = $("teammateTypeFilter");
  const methodFilter = $("teammateMethodFilter");
  const sortFilter = $("teammateSort");
  const minGamesFilter = $("teammateMinGames");
  const tableBody = $("teammateTableBody");
  const message = $("teammateMessage");
  const detailPanel = $("teammateDetailPanel");


  // =========================
  // 공통 함수
  // =========================

  function getFilters() {

    return {
      p_match_type: typeFilter.value || null,
      p_match_method: methodFilter.value || null
    };

  }


  function addCell(row, value, className = "") {

    const cell = document.createElement("td");

    cell.textContent = value;

    if (className) {
      cell.className = className;
    }

    row.appendChild(cell);

    return cell;

  }


  function showEmptyRow(body, text, columns) {

    body.replaceChildren();

    const row = document.createElement("tr");
    const cell = document.createElement("td");

    cell.colSpan = columns;
    cell.textContent = text;

    row.appendChild(cell);
    body.appendChild(row);

  }


  // 전체 데이터 조회
  // 200개씩 나누어 가져오기

  async function fetchAll(functionName, params, orders) {

    const rows = [];
    const pageSize = 200;

    let offset = 0;

    while (true) {

      let query = db.rpc(functionName, params);

      for (const order of orders) {

        query = query.order(
          order.column,
          { ascending: order.ascending }
        );

      }

      const { data, error } = await query.range(
        offset,
        offset + pageSize - 1
      );

      if (error) throw error;

      rows.push(...data);

      if (data.length < pageSize) break;

      offset += pageSize;

    }

    return rows;

  }


  // =========================
  // 같은팀 전적 불러오기
  // =========================

  async function loadTeammateStats() {

    const requestId = ++statsRequestId;

    closeDetail();

    allTeammates = [];
    $("teammateComparisonChart").replaceChildren();

    updateSummary();

    message.textContent =
      "같은팀 전적을 불러오는 중입니다.";

    showEmptyRow(
      tableBody,
      "불러오는 중...",
      8
    );

    try {

      const data = await fetchAll(
        "get_teammate_stats",
        getFilters(),
        [
          {
            column: "total_games",
            ascending: false
          },
          {
            column: "player_id",
            ascending: true
          }
        ]
      );

      if (requestId !== statsRequestId) return;

      allTeammates = data.map(player => ({

        ...player,

        total_games: Number(player.total_games),

        wins: Number(player.wins),

        draws: Number(player.draws),

        losses: Number(player.losses),

        win_rate: Number(player.win_rate)

      }));

      updateSummary();

      renderTeammateTable();

    } catch (error) {

      if (requestId !== statsRequestId) return;

      console.error(error);

      message.textContent =
        "불러오기 실패: " + error.message;

      showEmptyRow(
        tableBody,
        "같은팀 전적을 불러오지 못했습니다.",
        8
      );

    }

  }


  // =========================
  // 상단 요약 통계
  // =========================

  function updateSummary() {

    $("teammateTotal").textContent =
      allTeammates.length + "명";

    if (allTeammates.length === 0) {

      $("mostPlayedTeammate").textContent = "-";

      $("highestTeammateRate").textContent = "-";

      return;

    }

    const mostPlayed = [...allTeammates].sort(
      (a, b) => b.total_games - a.total_games
    )[0];

    const highestRate = [...allTeammates].sort(
      (a, b) =>
        b.win_rate - a.win_rate ||
        b.total_games - a.total_games
    )[0];

    $("mostPlayedTeammate").textContent =
      mostPlayed.player_name;

    $("highestTeammateRate").textContent =
      highestRate.win_rate.toFixed(1) + "%";

    $("mostPlayedTeammate").title =
      mostPlayed.total_games + "경기";

    $("highestTeammateRate").title =
      highestRate.player_name;

  }


  // =========================
  // 같은팀 전적 표 표시
  // =========================

  function renderTeammateTable() {

    const keyword =
      search.value.trim().toLowerCase();

    const minimumGames = Number(minGamesFilter.value);

const filtered = allTeammates.filter(player =>

  player.player_name
    .toLowerCase()
    .includes(keyword)

  && player.total_games >= minimumGames

);

    const sortFunctions = {

      total: (a, b) =>
        b.total_games - a.total_games,

      rate: (a, b) =>
        b.win_rate - a.win_rate,

      lowRate: (a, b) =>
        a.win_rate - b.win_rate,

      wins: (a, b) =>
        b.wins - a.wins,

      losses: (a, b) =>
        b.losses - a.losses,

      recent: (a, b) =>
        b.last_match_date.localeCompare(
          a.last_match_date
        ),

      name: (a, b) =>
        a.player_name.localeCompare(
          b.player_name,
          "ko"
        )

    };

    const compare =
      sortFunctions[sortFilter.value]
      || sortFunctions.total;

    filtered.sort((a, b) =>

      compare(a, b) ||
      b.total_games - a.total_games ||
      a.player_name.localeCompare(
        b.player_name,
        "ko"
      )

    );

    tableBody.replaceChildren();

    message.textContent =
      "총 " + filtered.length + "명의 팀원";
      renderTeammateComparison(filtered);

    if (filtered.length === 0) {

      showEmptyRow(
        tableBody,
        "해당하는 같은팀 전적이 없습니다.",
        8
      );

      return;

    }

    filtered.forEach((player, index) => {

      const row = document.createElement("tr");

      addCell(row, index + 1);

      const nameCell = document.createElement("td");

      const nameButton =
        document.createElement("button");

      nameButton.type = "button";

      nameButton.className =
        "opponent-name-button";

      nameButton.textContent =
        player.player_name;

      nameButton.addEventListener("click", () => {

        showTeammateDetail(player);

      });

      nameCell.appendChild(nameButton);

      row.appendChild(nameCell);

      addCell(row, player.total_games);

      addCell(row, player.wins, "op-win");

      addCell(row, player.draws, "op-draw");

      addCell(row, player.losses, "op-loss");

      addCell(
        row,
        player.win_rate.toFixed(1) + "%",
        "op-rate"
      );

      addCell(
        row,
        player.last_match_date || "-"
      );

      tableBody.appendChild(row);

    });

  }


  // =========================
  // 선수별 상세 전적
  // =========================

  async function showTeammateDetail(player) {

    const requestId = ++detailRequestId;

    selectedPlayerId = player.player_id;

    detailPanel.style.display = "block";

    $("teammateDetailName").textContent =
      player.player_name + " 같은팀 전적";

    $("teammateDetailTotal").textContent =
      player.total_games + "경기";

    $("teammateDetailWins").textContent =
      player.wins + "회";

    $("teammateDetailDraws").textContent =
      player.draws + "회";

    $("teammateDetailLosses").textContent =
      player.losses + "회";

    $("teammateDetailRate").textContent =
      player.win_rate.toFixed(1) + "%";

    drawDonut(player);

    $("teammateTypeBreakdown").replaceChildren();

    showEmptyRow(
      $("teammateHistoryBody"),
      "경기 기록을 불러오는 중...",
      8
    );

    $("teammateDetailMessage").textContent =
      "불러오는 중입니다.";

    detailPanel.scrollIntoView({
      behavior: "smooth",
      block: "start"
    });

    try {

      const matches = await fetchAll(
        "get_teammate_matches",
        {
          p_player_id: player.player_id,
          ...getFilters()
        },
        [
          {
            column: "match_date",
            ascending: false
          },
          {
            column: "id",
            ascending: false
          }
        ]
      );

      if (requestId !== detailRequestId) return;

      if (selectedPlayerId !== player.player_id) {
        return;
      }

      renderTypeBreakdown(matches);

      renderTeammateHistory(matches);

      $("teammateDetailMessage").textContent =
        "총 " + matches.length + "경기";

    } catch (error) {

      if (requestId !== detailRequestId) return;

      console.error(error);

      $("teammateDetailMessage").textContent =
        "불러오기 실패: " + error.message;

      showEmptyRow(
        $("teammateHistoryBody"),
        "경기 기록 조회 실패",
        8
      );

    }

  }


  // =========================
  // 승무패 원형 그래프
  // =========================

  function drawDonut(player) {

    const donut = $("teammateDonut");

    if (player.total_games === 0) {

      donut.style.background = "#E8E3EC";

      return;

    }

    const winPercent =
      player.wins / player.total_games * 100;

    const drawPercent =
      player.draws / player.total_games * 100;

    const drawEnd =
      winPercent + drawPercent;

    donut.style.background = `
      conic-gradient(
        #80B597 0% ${winPercent}%,
        #C7B276 ${winPercent}% ${drawEnd}%,
        #D39B9B ${drawEnd}% 100%
      )
    `;

  }


  // =========================
  // 종류별 같은팀 전적 그래프
  // =========================

  function renderTypeBreakdown(matches) {

    const container =
      $("teammateTypeBreakdown");

    container.replaceChildren();

    const types = [
      "펀딩킬내기",
      "공장킬내기",
      "선입킬내기",
      "배그랜드",
      "기타"
    ];

    types.forEach(type => {

      const games = matches.filter(
        match => match.match_type === type
      );

      if (games.length === 0) return;

      const wins = games.filter(
        match => match.result === "승"
      ).length;

      const draws = games.filter(
        match => match.result === "무"
      ).length;

      const losses = games.filter(
        match => match.result === "패"
      ).length;

      const total = games.length;

      const winRate = wins / total * 100;

      const item = document.createElement("div");

      item.className =
        "opponent-breakdown-item";

      const heading =
        document.createElement("div");

      heading.className =
        "opponent-breakdown-heading";

      const name = document.createElement("span");

      name.textContent = type;

      const rate = document.createElement("span");

      rate.textContent =
        winRate.toFixed(1) + "%";

      heading.append(name, rate);

      const bar = document.createElement("div");

      bar.className = "opponent-result-bar";

      [
        [wins, "opponent-bar-win"],
        [draws, "opponent-bar-draw"],
        [losses, "opponent-bar-loss"]

      ].forEach(([count, className]) => {

        const segment =
          document.createElement("div");

        segment.className = className;

        segment.style.width =
          (count / total * 100) + "%";

        bar.appendChild(segment);

      });

      const caption =
        document.createElement("p");

      caption.className =
        "opponent-breakdown-caption";

      caption.textContent =
        total + "경기 · " +
        wins + "승 " +
        draws + "무 " +
        losses + "패";

      item.append(heading, bar, caption);

      container.appendChild(item);

    });

  }


  // =========================
  // 과거 경기 기록
  // =========================

  function renderTeammateHistory(matches) {

    const body = $("teammateHistoryBody");

    body.replaceChildren();

    if (matches.length === 0) {

      showEmptyRow(
        body,
        "경기 기록이 없습니다.",
        8
      );

      return;

    }

    matches.forEach(match => {

      const row = document.createElement("tr");

      const resultClass = {

        "승": "op-win",

        "무": "op-draw",

        "패": "op-loss"

      };

      addCell(row, match.match_date);

      addCell(row, match.match_type);

      addCell(row, match.match_method);

      addCell(
        row,
        match.result,
        resultClass[match.result] || ""
      );

      addCell(row, match.team_count + "팀");

      addCell(row, match.ranking + "위");

      addCell(
        row,
        match.ping
          ? match.ping + "번핑"
          : "-"
      );

      addCell(row, match.memo || "-");

      body.appendChild(row);

    });

  }
// =========================
// 팀원별 승률 비교 그래프
// =========================

function renderTeammateComparison(players) {

  const container = $("teammateComparisonChart");

  container.replaceChildren();

  if (players.length === 0) {

    const empty = document.createElement("div");

    empty.className = "empty-state";

    empty.textContent =
      "조건에 해당하는 팀원 전적이 없습니다.";

    container.appendChild(empty);

    return;

  }

  const sorted = [...players].sort((a, b) =>

    b.win_rate - a.win_rate ||
    b.total_games - a.total_games

  );

  sorted.forEach(player => {

    const item = document.createElement("div");

    item.className = "teammate-chart-item";

    const heading = document.createElement("div");

    heading.className = "teammate-chart-heading";

    const name = document.createElement("span");

    name.className = "teammate-chart-name";

    name.textContent = player.player_name;

    const games = document.createElement("span");

    games.className = "teammate-chart-games";

    games.textContent =
      player.total_games + "경기";

    const rate = document.createElement("span");

    rate.className = "teammate-chart-rate";

    rate.textContent =
      player.win_rate.toFixed(1) + "%";

    heading.append(name, games, rate);

    const track = document.createElement("div");

    track.className = "teammate-chart-track";

    const bar = document.createElement("div");

    bar.className = "teammate-chart-bar";

    bar.style.width = player.win_rate + "%";

    track.appendChild(bar);

    item.append(heading, track);

    container.appendChild(item);

  });

}

  // =========================
  // 상세 전적 닫기
  // =========================

  function closeDetail() {

    detailRequestId++;

    selectedPlayerId = null;

    detailPanel.style.display = "none";

  }


  // =========================
  // 이벤트 연결
  // =========================

  search.addEventListener(
    "input",
    renderTeammateTable
  );

  sortFilter.addEventListener(
    "change",
    renderTeammateTable
  );
  minGamesFilter.addEventListener(
  "change",
  () => {
    closeDetail();
    renderTeammateTable();
  }
);

  typeFilter.addEventListener(
    "change",
    loadTeammateStats
  );

  methodFilter.addEventListener(
    "change",
    loadTeammateStats
  );

  $("refreshTeammates").addEventListener(
    "click",
    loadTeammateStats
  );

  $("closeTeammateDetail").addEventListener(
    "click",
    closeDetail
  );


  // 같은팀 전적 메뉴 진입 시 최신 데이터 조회

  const observer = new MutationObserver(() => {

    if (page.classList.contains("active")) {

      loadTeammateStats();

    }

  });

  observer.observe(page, {
    attributes: true,
    attributeFilter: ["class"]
  });


  // 첫 화면이 같은팀 전적일 경우

  if (page.classList.contains("active")) {

    loadTeammateStats();

  }

});