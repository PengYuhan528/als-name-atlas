"use strict";

(() => {
  const SVG_NS = "http://www.w3.org/2000/svg";
  const UNITS = ["street", "building", "estate/facility"];
  const CATEGORIES = ["Transliteration", "Free translation", "Hybrid", "Other"];
  const CATEGORY_COLORS = {
    Transliteration: "#2e6f6a",
    "Free translation": "#8a9947",
    Hybrid: "#c28532",
    Other: "#925965"
  };
  const UNIT_COLORS = {
    street: "#2e6f6a",
    building: "#315a70",
    "estate/facility": "#8b6d3f"
  };

  const sankey = document.querySelector("#sankeyChart");
  const treemap = document.querySelector("#treemapChart");
  const heatmap = document.querySelector("#heatmapChart");
  const metricSelect = document.querySelector("#heatmapMetric");

  if (!sankey || !treemap || !heatmap || !globalThis.ALS_APP) return;

  function svgNode(tag, attrs = {}, text) {
    const node = document.createElementNS(SVG_NS, tag);
    for (const [key, value] of Object.entries(attrs)) {
      if (value !== undefined && value !== null) node.setAttribute(key, String(value));
    }
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function clear(svg, height) {
    svg.replaceChildren();
    svg.setAttribute("viewBox", `0 0 760 ${height}`);
    svg.setAttribute("preserveAspectRatio", "xMidYMid meet");
  }

  function addTitle(parent, text) {
    parent.append(svgNode("title", {}, text));
  }

  function activate(node, callback) {
    node.setAttribute("tabindex", "0");
    node.setAttribute("role", "button");
    node.style.cursor = "pointer";
    node.addEventListener("click", callback);
    node.addEventListener("keydown", (event) => {
      if (event.key === "Enter" || event.key === " ") {
        event.preventDefault();
        callback(event);
      }
    });
  }

  function noData(svg, height, message) {
    clear(svg, height);
    svg.append(
      svgNode(
        "text",
        {
          x: 380,
          y: height / 2,
          "text-anchor": "middle",
          fill: "#64727f",
          "font-size": 14,
          "font-family": "Avenir Next, Segoe UI, sans-serif"
        },
        message
      )
    );
  }

  function makeCounts(rows) {
    const counts = Object.fromEntries(UNITS.map((unit) => [unit, Object.fromEntries(CATEGORIES.map((cat) => [cat, 0]))]));
    for (const row of rows) {
      if (counts[row.unit] && Object.hasOwn(counts[row.unit], row.category)) {
        counts[row.unit][row.category] += 1;
      }
    }
    return counts;
  }

  function selectionPatch(unit, category) {
    const current = ALS_APP.getState();
    const bothSelected = unit && category && current.unit === unit && current.category === category;
    return {
      unit: bothSelected || (unit && !category && current.unit === unit) ? "" : unit,
      category: bothSelected || (category && !unit && current.category === category) ? "" : category
    };
  }

  function selectFromChart(unit, category) {
    ALS_APP.applyChartFilter(selectionPatch(unit, category));
  }

  function positionNodes(items, height, gap) {
    const total = items.reduce((sum, item) => sum + item.value, 0);
    const available = height - gap * Math.max(0, items.length - 1);
    let y = 0;
    return items.map((item) => {
      const nodeHeight = total > 0 ? Math.max(2, (item.value / total) * available) : 2;
      const node = { ...item, y, height: nodeHeight };
      y += nodeHeight + gap;
      return node;
    });
  }

  function renderSankey(rows) {
    const lang = ALS_APP.getState().lang;
    const text = ALS_APP.translations[lang];
    if (!rows.length) {
      noData(sankey, 310, text.chartNoData);
      return;
    }

    const counts = makeCounts(rows);
    const unitTotals = UNITS.map((unit) => ({
      kind: "unit",
      valueName: unit,
      label: ALS_APP.unitLabels[lang][unit],
      value: CATEGORIES.reduce((sum, cat) => sum + counts[unit][cat], 0)
    }));
    const categoryTotals = CATEGORIES.map((category) => ({
      kind: "category",
      valueName: category,
      label: ALS_APP.categoryLabels[lang][category],
      value: UNITS.reduce((sum, unit) => sum + counts[unit][category], 0)
    }));

    clear(sankey, 320);
    const width = 760;
    const height = 320;
    const margin = { top: 24, right: 190, bottom: 20, left: 175 };
    const plotHeight = height - margin.top - margin.bottom;
    const leftX = margin.left;
    const rightX = width - margin.right;
    const nodeWidth = 15;
    const leftNodes = positionNodes(unitTotals, plotHeight, 16).map((node) => ({
      ...node,
      y: node.y + margin.top
    }));
    const rightNodes = positionNodes(categoryTotals, plotHeight, 18).map((node) => ({
      ...node,
      y: node.y + margin.top
    }));
    const leftMap = Object.fromEntries(leftNodes.map((node) => [node.valueName, node]));
    const rightMap = Object.fromEntries(rightNodes.map((node) => [node.valueName, node]));
    const linkGroup = svgNode("g", { "aria-label": "Sankey flows" });
    const unitOffsets = Object.fromEntries(UNITS.map((unit) => [unit, 0]));
    const categoryOffsets = Object.fromEntries(CATEGORIES.map((cat) => [cat, 0]));

    for (const unit of UNITS) {
      for (const category of CATEGORIES) {
        const count = counts[unit][category];
        if (!count) continue;
        const leftNode = leftMap[unit];
        const rightNode = rightMap[category];
        const unitHeight = leftNode.height * (count / Math.max(1, leftNode.value));
        const categoryHeight = rightNode.height * (count / Math.max(1, rightNode.value));
        const y0 = leftNode.y + unitOffsets[unit] + unitHeight / 2;
        const y1 = rightNode.y + categoryOffsets[category] + categoryHeight / 2;
        const path = svgNode("path", {
          d: `M ${leftX + nodeWidth} ${y0} C ${leftX + 130} ${y0}, ${rightX - 130} ${y1}, ${rightX} ${y1}`,
          fill: "none",
          stroke: UNIT_COLORS[unit],
          "stroke-width": Math.max(1.5, Math.min(unitHeight, categoryHeight)),
          "stroke-opacity": 0.3
        });
        addTitle(path, `${leftNode.label} → ${rightNode.label}: ${count}`);
        activate(path, () => selectFromChart(unit, category));
        path.addEventListener("mouseenter", () => path.setAttribute("stroke-opacity", "0.58"));
        path.addEventListener("mouseleave", () => path.setAttribute("stroke-opacity", "0.3"));
        linkGroup.append(path);
        unitOffsets[unit] += unitHeight;
        categoryOffsets[category] += categoryHeight;
      }
    }
    sankey.append(linkGroup);

    function drawNode(node, x, side) {
      const group = svgNode("g");
      const current = ALS_APP.getState();
      const selected = side === "left"
        ? current.unit === node.valueName
        : current.category === node.valueName;
      const rect = svgNode("rect", {
        x,
        y: node.y,
        width: nodeWidth,
        height: Math.max(2, node.height),
        rx: 4,
        fill: side === "left" ? UNIT_COLORS[node.valueName] : CATEGORY_COLORS[node.valueName],
        stroke: selected ? "#17232d" : "#fffdfa",
        "stroke-width": selected ? 2.5 : 1
      });
      const labelX = side === "left" ? x - 10 : x + nodeWidth + 10;
      const anchor = side === "left" ? "end" : "start";
      const label = svgNode(
        "text",
        {
          x: labelX,
          y: node.y + Math.max(14, node.height / 2) + 4,
          "text-anchor": anchor,
          fill: "#17232d",
          "font-size": 11,
          "font-weight": 700,
          "font-family": "Avenir Next, Segoe UI, PingFang TC, sans-serif"
        },
        node.label
      );
      const countLabel = svgNode(
        "text",
        {
          x: labelX,
          y: node.y + Math.max(14, node.height / 2) + 20,
          "text-anchor": anchor,
          fill: "#64727f",
          "font-size": 10,
          "font-family": "Avenir Next, Segoe UI, sans-serif"
        },
        String(node.value)
      );
      group.append(rect, label, countLabel);
      addTitle(group, `${node.label}: ${node.value}`);
      activate(group, () => {
        if (side === "left") selectFromChart(node.valueName, "");
        else selectFromChart("", node.valueName);
      });
      return group;
    }

    const nodes = svgNode("g");
    for (const node of leftNodes) nodes.append(drawNode(node, leftX, "left"));
    for (const node of rightNodes) nodes.append(drawNode(node, rightX, "right"));
    sankey.append(nodes);
  }

  function renderTreemap(rows) {
    const lang = ALS_APP.getState().lang;
    const text = ALS_APP.translations[lang];
    if (!rows.length) {
      noData(treemap, 310, text.chartNoData);
      return;
    }

    const counts = makeCounts(rows);
    const total = rows.length;
    const width = 760;
    const height = 310;
    const margin = 18;
    const gap = 7;
    const innerHeight = height - margin * 2;
    clear(treemap, height);
    let y = margin;
    const visibleUnits = UNITS.filter((unit) => UNITS.reduce((sum, u) => sum + Object.values(counts[u]).reduce((a, b) => a + b, 0), 0) > 0);
    const grandTotal = Math.max(1, total);

    for (const unit of visibleUnits) {
      const unitTotal = CATEGORIES.reduce((sum, cat) => sum + counts[unit][cat], 0);
      if (!unitTotal) continue;
      const rowHeight = Math.max(34, (unitTotal / grandTotal) * (innerHeight - gap * (visibleUnits.length - 1)));
      const group = svgNode("g");
      const rowBg = svgNode("rect", {
        x: margin,
        y,
        width: width - margin * 2,
        height: rowHeight,
        rx: 8,
        fill: "#f2efe9",
        stroke: "#d8d1c5"
      });
      addTitle(rowBg, `${ALS_APP.unitLabels[lang][unit]}: ${unitTotal}`);
      activate(rowBg, () => selectFromChart(unit, ""));
      group.append(rowBg);

      let x = margin;
      const usableWidth = width - margin * 2;
      for (const category of CATEGORIES) {
        const count = counts[unit][category];
        if (!count) continue;
        const tileWidth = (count / unitTotal) * usableWidth;
        const tile = svgNode("rect", {
          x,
          y,
          width: Math.max(0, tileWidth - 2),
          height: rowHeight,
          rx: 6,
          fill: CATEGORY_COLORS[category],
          "fill-opacity": 0.84,
          stroke: "#fffdfa",
          "stroke-width": 1
        });
        addTitle(tile, `${ALS_APP.unitLabels[lang][unit]} / ${ALS_APP.categoryLabels[lang][category]}: ${count}`);
        activate(tile, () => selectFromChart(unit, category));
        group.append(tile);
        if (tileWidth > 72) {
          const pct = ((count / unitTotal) * 100).toFixed(1);
          const label = svgNode(
            "text",
            {
              x: x + 8,
              y: y + Math.min(26, rowHeight - 14),
              fill: "#fff",
              "font-size": 10,
              "font-weight": 750,
              "font-family": "Avenir Next, Segoe UI, PingFang TC, sans-serif"
            },
            `${ALS_APP.categoryLabels[lang][category]} ${pct}%`
          );
          group.append(label);
        }
        x += tileWidth;
      }

      const unitLabel = svgNode(
        "text",
        {
          x: margin + 8,
          y: y + rowHeight - 9,
          fill: "#fff",
          stroke: "rgba(23,35,45,.55)",
          "stroke-width": 2.5,
          "paint-order": "stroke",
          "font-size": 10,
          "font-weight": 800,
          "font-family": "Avenir Next, Segoe UI, PingFang TC, sans-serif"
        },
        `${ALS_APP.unitLabels[lang][unit]} · ${unitTotal}`
      );
      group.append(unitLabel);
      treemap.append(group);
      y += rowHeight + gap;
    }
  }

  function mixColor(start, end, amount) {
    const parse = (hex) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
    const a = parse(start);
    const b = parse(end);
    const rgb = a.map((value, i) => Math.round(value + (b[i] - value) * amount));
    return `rgb(${rgb.join(",")})`;
  }

  function renderHeatmap(rows) {
    const appState = ALS_APP.getState();
    const lang = appState.lang;
    const text = ALS_APP.translations[lang];
    if (!rows.length) {
      noData(heatmap, 320, text.chartNoData);
      return;
    }

    const counts = makeCounts(rows);
    const rowTotals = Object.fromEntries(UNITS.map((unit) => [unit, CATEGORIES.reduce((sum, cat) => sum + counts[unit][cat], 0)]));
    const maxCount = Math.max(1, ...UNITS.flatMap((unit) => CATEGORIES.map((cat) => counts[unit][cat])));
    const width = 760;
    const height = 320;
    const margin = { top: 88, right: 28, bottom: 34, left: 140 };
    const plotWidth = width - margin.left - margin.right;
    const plotHeight = height - margin.top - margin.bottom;
    const cellWidth = plotWidth / CATEGORIES.length;
    const cellHeight = plotHeight / UNITS.length;
    clear(heatmap, height);

    CATEGORIES.forEach((category, index) => {
      const x = margin.left + index * cellWidth + cellWidth / 2;
      const label = svgNode(
        "text",
        {
          x,
          y: margin.top - 12,
          "text-anchor": "end",
          transform: `rotate(-28 ${x} ${margin.top - 12})`,
          fill: "#52616c",
          "font-size": 10,
          "font-weight": 700,
          "font-family": "Avenir Next, Segoe UI, PingFang TC, sans-serif"
        },
        ALS_APP.categoryLabels[lang][category]
      );
      heatmap.append(label);
    });

    UNITS.forEach((unit, rowIndex) => {
      const y = margin.top + rowIndex * cellHeight;
      const unitLabel = svgNode(
        "text",
        {
          x: margin.left - 12,
          y: y + cellHeight / 2 + 4,
          "text-anchor": "end",
          fill: "#17232d",
          "font-size": 11,
          "font-weight": 700,
          "font-family": "Avenir Next, Segoe UI, PingFang TC, sans-serif"
        },
        ALS_APP.unitLabels[lang][unit]
      );
      heatmap.append(unitLabel);

      CATEGORIES.forEach((category, columnIndex) => {
        const count = counts[unit][category];
        const share = rowTotals[unit] ? count / rowTotals[unit] : 0;
        const intensity = appState.metric === "share" ? share : count / maxCount;
        const x = margin.left + columnIndex * cellWidth;
        const cell = svgNode("g");
        const rect = svgNode("rect", {
          x: x + 2,
          y: y + 2,
          width: cellWidth - 4,
          height: cellHeight - 4,
          rx: 7,
          fill: mixColor("#f4f1ea", "#2e6f6a", Math.min(1, intensity)),
          stroke: appState.unit === unit && appState.category === category ? "#17232d" : "#fffdfa",
          "stroke-width": appState.unit === unit && appState.category === category ? 2.5 : 2
        });
        const value = appState.metric === "share" ? `${(share * 100).toFixed(1)}%` : String(count);
        const valueText = svgNode(
          "text",
          {
            x: x + cellWidth / 2,
            y: y + cellHeight / 2 + 4,
            "text-anchor": "middle",
            fill: intensity > 0.56 ? "#fff" : "#17232d",
            "font-size": 11,
            "font-weight": 800,
            "font-family": "Avenir Next, Segoe UI, sans-serif"
          },
          value
        );
        cell.append(rect, valueText);
        addTitle(cell, `${ALS_APP.unitLabels[lang][unit]} / ${ALS_APP.categoryLabels[lang][category]}: ${count} (${(share * 100).toFixed(1)}%)`);
        activate(cell, () => selectFromChart(unit, category));
        heatmap.append(cell);
      });
    });
  }

  function renderVisualizations(detail) {
    const rows = detail?.rows || ALS_APP.getFilteredData();
    const appState = ALS_APP.getState();
    metricSelect.value = appState.metric;
    renderSankey(rows);
    renderTreemap(rows);
    renderHeatmap(rows);
  }

  metricSelect.addEventListener("change", () => {
    ALS_APP.applyChartFilter({ metric: metricSelect.value });
  });
  window.addEventListener("als:rendered", (event) => renderVisualizations(event.detail));
  renderVisualizations();
})();
