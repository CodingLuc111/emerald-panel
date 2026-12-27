"use client";

import { useEffect, useRef } from "react";
import {
  BarController,
  BarElement,
  CategoryScale,
  Chart as ChartJS,
  LinearScale,
  Tooltip,
  type ChartOptions,
} from "chart.js";
import { Bar } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, BarElement, BarController, Tooltip);

/** Value labels above each bar, like the reference dashboard. */
const valueLabels = {
  id: "valueLabels",
  afterDatasetsDraw(chart: ChartJS) {
    const { ctx } = chart;
    const meta = chart.getDatasetMeta(0);
    ctx.save();
    ctx.font = "500 11px Inter, sans-serif";
    ctx.fillStyle = "#8B9A93";
    ctx.textAlign = "center";
    meta.data.forEach((bar, i) => {
      const value = chart.data.datasets[0].data[i];
      ctx.fillText(String(value ?? 0), bar.x, bar.y - 10);
    });
    ctx.restore();
  },
};

ChartJS.register(valueLabels);

export function SessionBars({ labels, values }: { labels: string[]; values: number[] }) {
  const ref = useRef<ChartJS<"bar">>(null);

  useEffect(() => {
    const chart = ref.current;
    if (!chart) return;
    const { ctx } = chart;
    const gradient = ctx.createLinearGradient(0, 0, 0, 210);
    gradient.addColorStop(0, "rgba(52,211,153,0.85)");
    gradient.addColorStop(1, "rgba(52,211,153,0.18)");
    chart.data.datasets[0].backgroundColor = gradient;
    chart.update("none");
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const data = {
    labels,
    datasets: [
      {
        data: values,
        backgroundColor: "rgba(52,211,153,0.4)",
        hoverBackgroundColor: "#34D399",
        borderRadius: 3,
        borderSkipped: false as const,
        barPercentage: 0.55,
        categoryPercentage: 0.9,
        maxBarThickness: 14,
      },
    ],
  };

  const options: ChartOptions<"bar"> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 400 },
    layout: { padding: { top: 18 } },
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#0D1210",
        borderColor: "#1E2A24",
        borderWidth: 1,
        titleColor: "#8B9A93",
        bodyColor: "#E9F1ED",
        titleFont: { family: "Inter", size: 10 },
        bodyFont: { family: "Inter", size: 12, weight: 600 },
        padding: 10,
        displayColors: false,
        callbacks: { label: (ctx) => `${ctx.parsed.y} sessions` },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: "#5A6862",
          font: { family: "Inter", size: 10 },
          maxRotation: 0,
          autoSkip: true,
          maxTicksLimit: 7,
        },
      },
      y: {
        display: false,
        beginAtZero: true,
        suggestedMax: Math.max(...values, 1) * 1.35,
      },
    },
  };

  return (
    <div className="h-[240px] w-full">
      <Bar ref={ref} data={data} options={options} />
    </div>
  );
}


