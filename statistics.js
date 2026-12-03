document.addEventListener("DOMContentLoaded", () => {

  const page = document.getElementById("statistics");

  if (!page) return;

  const $ = id => document.getElementById(id);

  const colors = {
    purple: "#B9A3D8",
    purpleDark: "#796393",
    green: "#80B597",
    yellow: "#C7B276",
    red: "#D39B9B",
    gray: "#E8E3EC",
    text: "#494253"
  };

  const charts = {};

  let statsRequestId = 0;
  let factoryRequestId = 0;

  const matchTypes = [
    "펀딩킬내기",
    "공장킬내기",
    "선입킬내기",
    "배그랜드",
    "기타"
  ];

  const matchMethods = [
    "킬내기",
    "킬딜내기",
    "워크룰",
    "빙고킬내기",
    "깐부킬내기",
    "솔쿼드킬내기",
    "기타"
  ];

  const roles = [
    "1번핑",
    "2번핑",
    "3번핑",
    "4번핑"
  ];


  // =====================================
  // 공통 함수
  // =====================================

  function setText(id, value) {

    $(id).textContent = value;

  }

  function number(value) {

    return Number(value ?? 0);

  }

  function formatRate(value, total) {

    if (number(total) === 0 || value == null) {
      return "-";
    }

    return number(value).toFixed(1) + "%";

  }

  async function rpc(name, params = {}) {

    const { data, error } = await db.rpc(name, params);

    if (error) throw error;

    return data ?? [];

  }

  function createChart(id, config) {

    if (charts[id]) {
      charts[id].destroy();
      delete charts[id];
    }

    if (typeof Chart === "undefined") {
      throw new Error("Chart.js 연결을 확인하세요.");
    }

    charts[id] = new Chart($(id), config);

  }

  function createElement(tag, text, className = "") {

    const element = document.createElement(tag);

    element.textContent = text;

    if (className) {
      element.className = className;
    }

    return element;

  }


  // =====================================
  // 기간 필터
  // =====================================

  function getKoreanToday() {

    const parts = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Asia/Seoul",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    }).formatToParts(new Date());

    const get = type =>
      parts.find(part => part.type === type).value;

    return `${get("year")}-${get("month")}-${get("day")}`;

  }

  function getFilters() {

    const period = $("statisticsPeriod").value;

    const filters = {
      p_start_date: null,
      p_end_date: null,
      p_recent_limit: null
    };

    const today = getKoreanToday();

    if (period === "month") {

      filters.p_start_date = today.slice(0, 7) + "-01";
      filters.p_end_date = today;

    } else if (period === "lastMonth") {

      const [year, month] = today.split("-").map(Number);

      const start = new Date(Date.UTC(year, month - 2, 1));
      const end = new Date(Date.UTC(year, month - 1, 0));

      filters.p_start_date =
        start.toISOString().slice(0, 10);

      filters.p_end_date =
        end.toISOString().slice(0, 10);

    } else if (period === "custom") {

      filters.p_start_date =
        $("statisticsStartDate").value || null;

      filters.p_end_date =
        $("statisticsEndDate").value || null;

      if (
        filters.p_start_date &&
        filters.p_end_date &&
        filters.p_start_date > filters.p_end_date
      ) {
        throw new Error("시작일은 종료일보다 늦을 수 없습니다.");
      }

    } else if (["10", "30", "50"].includes(period)) {

      filters.p_recent_limit = Number(period);

    }

    return filters;

  }


  // =====================================
  // 전체 경기 요약
  // =====================================

  function renderSummary(data) {

    setText("statsTotalGames", number(data.total_games));
    setText("statsWins", number(data.wins));
    setText("statsDraws", number(data.draws));
    setText("statsLosses", number(data.losses));

    setText(
      "statsWinRate",
      formatRate(data.win_rate, data.total_games)
    );

  }


  // =====================================
  // 펀딩킬내기 주요 성적
  // =====================================

  function renderFunding(data) {

    const total = number(data.total_games);
    const wins = number(data.wins);
    const draws = number(data.draws);
    const losses = number(data.losses);

    setText("fundingTotal", total);
    setText("fundingWins", wins);
    setText("fundingDraws", draws);
    setText("fundingLosses", losses);

    setText(
      "fundingWinRate",
      formatRate(data.win_rate, total)
    );

    setText(
      "fundingMaxWinStreak",
      number(data.max_win_streak) + "연승"
    );

    setText(
      "fundingMaxLossStreak",
      number(data.max_loss_streak) + "연패"
    );

    const current = $("fundingCurrentStreak");

    current.classList.remove("stats-win", "stats-loss");

    if (data.current_streak_type === "승") {

      current.textContent =
        number(data.current_streak) + "연승";

      current.classList.add("stats-win");

    } else if (data.current_streak_type === "패") {

      current.textContent =
        number(data.current_streak) + "연패";

      current.classList.add("stats-loss");

    } else {

      current.textContent = "-";

    }

    createChart("fundingResultChart", {

      type: "doughnut",

      data: {
        labels: total ? ["승리", "무승부", "패배"] : ["기록 없음"],

        datasets: [{
          data: total ? [wins, draws, losses] : [1],

          backgroundColor: total
            ? [colors.green, colors.yellow, colors.red]
            : [colors.gray],

          borderWidth: 0,
          hoverOffset: 3
        }]
      },

      options: {
        responsive: true,
        maintainAspectRatio: false,
        cutout: "78%",

        plugins: {
          legend: {
            display: false
          },

          tooltip: {
            enabled: total > 0
          }
        }
      }

    });

  }


  // =====================================
  // 평균 순위
  // =====================================

  function renderRankings(rows) {

    const factory = rows.find(
      row => row.match_type === "공장킬내기"
    ) || {};

    const land = rows.find(
      row => row.match_type === "배그랜드"
    ) || {};

    setText(
      "factoryAverageRank",
      factory.average_ranking == null
        ? "-"
        : number(factory.average_ranking).toFixed(2) + "위"
    );

    setText(
      "landAverageRank",
      land.average_ranking == null
        ? "-"
        : number(land.average_ranking).toFixed(2) + "위"
    );

    setText(
      "factoryRankingCount",
      number(factory.total_games) + "경기"
    );

    setText(
      "landRankingCount",
      number(land.total_games) + "경기"
    );

  }


  // =====================================
  // 공장 최근 경기 조회
  // =====================================

  async function loadFactoryRecent() {

    const requestId = ++factoryRequestId;

    $("factoryMatchDetail").style.display = "none";

    setText("factoryRecentMessage", "경기 기록을 불러오는 중...");

    try {

      const rows = await rpc("get_factory_recent", {

        p_limit: Number($("factoryRecentLimit").value)

      });

      if (requestId !== factoryRequestId) return;

      renderFactoryRecent(rows);

      setText(
        "factoryRecentMessage",
        "최근 " + rows.length + "경기"
      );

    } catch (error) {

      if (requestId !== factoryRequestId) return;

      console.error(error);

      renderFactoryRecent([]);

      setText(
        "factoryRecentMessage",
        "조회 실패: " + error.message
      );

    }

  }


  // =====================================
  // 공장 최근 경기 표시
  // =====================================

  function renderFactoryRecent(rows) {

    // 과거 경기부터 최신 경기 순서로 정렬

    const matches = [...rows].reverse();

    const total = matches.length;

    const wins = matches.filter(
      match => match.result === "승"
    ).length;

    const draws = matches.filter(
      match => match.result === "무"
    ).length;

    const losses = matches.filter(
      match => match.result === "패"
    ).length;

    setText("factoryRecentWins", wins);
    setText("factoryRecentDraws", draws);
    setText("factoryRecentLosses", losses);

    setText(
      "factoryRecentRate",
      total ? (wins / total * 100).toFixed(1) + "%" : "-"
    );

    // 승무패 비율 막대

    const resultBar = $("factoryResultBar");

    resultBar.replaceChildren();

    [
      [wins, colors.green],
      [draws, colors.yellow],
      [losses, colors.red]

    ].forEach(([count, color]) => {

      if (!total || !count) return;

      const segment = document.createElement("div");

      segment.style.width = (count / total * 100) + "%";
      segment.style.backgroundColor = color;

      resultBar.appendChild(segment);

    });

    // 최근 경기 승무패 칸

    const grid = $("factoryRecentGrid");

    grid.replaceChildren();

    if (!total) {

      grid.appendChild(
        createElement(
          "div",
          "등록된 공장킬내기 경기가 없습니다.",
          "empty-state"
        )
      );

    }

    matches.forEach((match, index) => {

      const button = document.createElement("button");

      button.type = "button";

      const resultClasses = {
        "승": "win",
        "무": "draw",
        "패": "lose"
      };

      button.className =
        "factory-result-cell " +
        (resultClasses[match.result] || "");

      button.textContent = match.result;

      button.title =
        match.match_date + " · " +
        match.ranking + "위";

      button.setAttribute(
        "aria-label",
        `${index + 1}번째 경기, ${match.result}, ${match.match_date}`
      );

      button.addEventListener("click", () => {

        grid.querySelectorAll("button").forEach(item => {
          item.classList.remove("selected");
        });

        button.classList.add("selected");

        showFactoryDetail(match, index + 1);

      });

      grid.appendChild(button);

    });

    // 누적 승률 변화

    let cumulativeWins = 0;

    const rates = matches.map((match, index) => {

      if (match.result === "승") {
        cumulativeWins++;
      }

      return Number(
        (cumulativeWins / (index + 1) * 100).toFixed(1)
      );

    });

    createChart("factoryTrendChart", {

      type: "line",

      data: {

        labels: matches.map((_, index) => index + 1),

        datasets: [{
          label: "누적 승률",
          data: rates,
          borderColor: colors.purpleDark,
          backgroundColor: "rgba(185,163,216,0.2)",
          fill: true,
          tension: 0,
          pointRadius: 3
        }]

      },

      options: rateChartOptions()

    });

  }


  // =====================================
  // 공장 경기 상세 정보
  // =====================================

  function showFactoryDetail(match, index) {

    const detail = $("factoryMatchDetail");

    detail.replaceChildren();

    const heading = createElement(
      "h3",
      index + "번째 경기 상세 정보"
    );

    detail.appendChild(heading);

    const fields = [

      ["경기 번호", "#" + match.match_id],

      ["날짜", match.match_date],

      ["방식", match.match_method],

      ["결과", match.result],

      ["순위", match.ranking + "위"],

      ["참여 팀 수", match.team_count + "팀"],

      ["우리팀", (match.members || []).join(", ") || "-"],

      ["맞밸", (match.opponents || []).join(", ") || "-"],

      ["역할", match.ping ? match.ping + "번핑" : "-"],

      ["메모", match.memo || "-"]

    ];

    fields.forEach(([label, value]) => {

      const row = document.createElement("div");

      row.className = "factory-detail-row";

      row.append(
        createElement("span", label),
        createElement("strong", value)
      );

      detail.appendChild(row);

    });

    detail.style.display = "block";

  }


  // =====================================
  // 승률 그래프 공통 설정
  // =====================================

  function rateChartOptions() {

    return {

      responsive: true,

      maintainAspectRatio: false,

      interaction: {
        mode: "index",
        intersect: false
      },

      scales: {

        y: {
          min: 0,
          max: 100,

          ticks: {
            callback: value => value + "%"
          }
        },

        x: {
          grid: {
            display: false
          }
        }

      },

      plugins: {

        legend: {
          position: "bottom"
        },

        tooltip: {
          callbacks: {

            label: context => {

              if (context.parsed.y == null) {
                return context.dataset.label + ": 기록 없음";
              }

              return context.dataset.label + ": " +
                Number(context.parsed.y).toFixed(1) + "%";

            }

          }
        }

      }

    };

  }


  // =====================================
  // 월별 통계
  // =====================================

  function renderMonthly(rows) {

    const labels = rows.map(row => row.month);

    const rateDataset = (label, key, color) => ({

      label,

      data: rows.map(row =>
        row[key] == null ? null : Number(row[key])
      ),

      borderColor: color,
      backgroundColor: color,

      tension: 0,
      pointRadius: 4,

      spanGaps: false

    });

    createChart("monthlyRateChart", {

      type: "line",

      data: {

        labels,

        datasets: [

          rateDataset(
            "전체",
            "win_rate",
            "#A5A2AD"
          ),

          rateDataset(
            "펀딩킬내기",
            "funding_win_rate",
            colors.purpleDark
          ),

          rateDataset(
            "공장킬내기",
            "factory_win_rate",
            colors.green
          )

        ]

      },

      options: rateChartOptions()

    });

    createChart("monthlyCountChart", {

      type: "bar",

      data: {

        labels,

        datasets: [{

          label: "전체 경기 수",

          data: rows.map(row => number(row.total_games)),

          backgroundColor: colors.purple,

          borderRadius: 5

        }]

      },

      options: {

        responsive: true,

        maintainAspectRatio: false,

        scales: {

          y: {
            beginAtZero: true,
            ticks: {
              precision: 0
            }
          },

          x: {
            grid: {
              display: false
            }
          }

        },

        plugins: {
          legend: {
            display: false
          }
        }

      }

    });

  }


  // =====================================
  // 분류별 통계 정리
  // =====================================

  function normalizeGroups(rows, categories) {

    return categories.map(name => {

      const row = rows.find(
        item => item.group_name === name
      );

      return {

        group_name: name,

        total_games: number(row?.total_games),

        wins: number(row?.wins),

        draws: number(row?.draws),

        losses: number(row?.losses),

        win_rate: row ? number(row.win_rate) : null

      };

    });

  }


  // =====================================
  // 승률 비교 막대
  // =====================================

  function renderGroupBars(id, rows) {

    const container = $(id);

    container.replaceChildren();

    rows.forEach(row => {

      const item = document.createElement("div");

      item.className = "statistics-group-item";

      const heading = document.createElement("div");

      heading.className = "statistics-group-heading";

      heading.append(

        createElement("strong", row.group_name),

        createElement(
          "span",
          row.total_games + "경기",
          "statistics-group-count"
        ),

        createElement(
          "strong",
          formatRate(row.win_rate, row.total_games),
          "statistics-group-rate"
        )

      );

      const track = document.createElement("div");

      track.className = "statistics-group-track";

      const bar = document.createElement("div");

      bar.className = "statistics-group-bar";

      bar.style.width = number(row.win_rate) + "%";

      track.appendChild(bar);

      item.append(heading, track);

      container.appendChild(item);

    });

  }


  // =====================================
  // 분류별 전적 표
  // =====================================

  function renderGroupTable(id, rows, firstLabel) {

    const container = $(id);

    container.replaceChildren();

    const wrap = document.createElement("div");

    wrap.className = "table-wrap";

    const table = document.createElement("table");

    table.className = "opponent-table";

    const thead = document.createElement("thead");

    const headRow = document.createElement("tr");

    [
      firstLabel,
      "경기 수",
      "승",
      "무",
      "패",
      "승률"

    ].forEach(label => {

      headRow.appendChild(
        createElement("th", label)
      );

    });

    thead.appendChild(headRow);

    const tbody = document.createElement("tbody");

    rows.forEach(row => {

      const tr = document.createElement("tr");

      tr.append(

        createElement("td", row.group_name),

        createElement("td", row.total_games),

        createElement("td", row.wins, "stats-win"),

        createElement("td", row.draws, "stats-draw"),

        createElement("td", row.losses, "stats-loss"),

        createElement(
          "td",
          formatRate(row.win_rate, row.total_games),
          "statistics-group-rate"
        )

      );

      tbody.appendChild(tr);

    });

    table.append(thead, tbody);

    wrap.appendChild(table);

    container.appendChild(wrap);

  }


  // =====================================
  // 역할별 통계
  // =====================================

  function renderRoles(rows) {

    const normalized = normalizeGroups(rows, roles);

    const unassigned = rows.find(
      row => row.group_name === "미지정"
    );

    createChart("roleRateChart", {

      type: "bar",

      data: {

        labels: roles,

        datasets: [{

          label: "역할별 승률",

          data: normalized.map(row => row.win_rate),

          backgroundColor: [
            "#D5B66F",
            "#B9A3D8",
            "#91B7D5",
            "#92BFA3"
          ],

          borderRadius: 5,

          maxBarThickness: 65

        }]

      },

      options: rateChartOptions()

    });

    renderGroupTable(
      "statisticsRoleTable",
      normalized,
      "역할"
    );

    setText(
      "unassignedRoleCount",
      "역할 미지정 경기: " +
      number(unassigned?.total_games) +
      "경기"
    );

  }


  // =====================================
  // 전체 통계 불러오기
  // =====================================

  async function loadStatistics() {

    const requestId = ++statsRequestId;

    setText("statisticsMessage", "통계를 불러오는 중...");

    try {

      const filters = getFilters();

      const [

        summary,

        funding,

        rankings,

        types,

        methods,

        roleRows,

        monthly

      ] = await Promise.all([

        rpc("get_dashboard_summary", filters),

        rpc("get_funding_stats", filters),

        rpc("get_average_rankings", filters),

        rpc("get_dashboard_groups", {
          p_group_by: "type",
          ...filters
        }),

        rpc("get_dashboard_groups", {
          p_group_by: "method",
          ...filters
        }),

        rpc("get_dashboard_groups", {
          p_group_by: "role",
          ...filters
        }),

        rpc("get_monthly_stats", filters)

      ]);

      if (requestId !== statsRequestId) return;

      renderSummary(summary[0] || {});

      renderFunding(funding[0] || {});

      renderRankings(rankings);

      renderMonthly(monthly);

      const typeRows =
        normalizeGroups(types, matchTypes);

      const methodRows =
        normalizeGroups(methods, matchMethods);

      renderGroupBars(
        "statisticsTypeBars",
        typeRows
      );

      renderGroupTable(
        "statisticsTypeTable",
        typeRows,
        "종류"
      );

      renderGroupBars(
        "statisticsMethodBars",
        methodRows
      );

      renderGroupTable(
        "statisticsMethodTable",
        methodRows,
        "방식"
      );

      renderRoles(roleRows);

      setText(
        "statisticsMessage",
        "통계 조회 완료 · " +
        number(summary[0]?.total_games) +
        "경기 기준"
      );

    } catch (error) {

      if (requestId !== statsRequestId) return;

      console.error(error);

      setText(
        "statisticsMessage",
        "조회 실패 (기존 통계가 남아 있을 수 있습니다): " +
        error.message
      );

    }

  }


  // =====================================
  // 이벤트 연결
  // =====================================

  $("statisticsPeriod").addEventListener("change", () => {

    const custom =
      $("statisticsPeriod").value === "custom";

    $("statisticsCustomDates").style.display =
      custom ? "flex" : "none";

    if (!custom) {

      loadStatistics();

    } else {

      statsRequestId++;

      setText(
        "statisticsMessage",
        "조회 기간을 선택하고 적용 버튼을 눌러주세요."
      );

    }

  });

  $("applyStatisticsDate").addEventListener(
    "click",
    loadStatistics
  );

  $("factoryRecentLimit").addEventListener(
    "change",
    loadFactoryRecent
  );

  $("refreshStatistics").addEventListener("click", () => {

    loadStatistics();

    loadFactoryRecent();

  });


  // =====================================
  // 전체 통계 페이지 진입 감지
  // =====================================

  let wasActive = page.classList.contains("active");

  const observer = new MutationObserver(() => {

    const active = page.classList.contains("active");

    if (active && !wasActive) {

      loadStatistics();

      loadFactoryRecent();

    }

    wasActive = active;

  });

  observer.observe(page, {

    attributes: true,

    attributeFilter: ["class"]

  });

  if (wasActive) {

    loadStatistics();

    loadFactoryRecent();

  }

});