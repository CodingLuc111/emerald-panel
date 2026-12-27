"use client";

import { useEffect, useRef } from "react";
import {
  CategoryScale,
  Chart as ChartJS,
  Filler,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
  type ChartOptions,
} from "chart.js";
import { Line } from "react-chartjs-2";

ChartJS.register(CategoryScale, LinearScale, PointElement, LineElement, Filler, Tooltip);

export function VolumeChart({
  labels,
  values,
  empty,
}: {
  labels: string[];
  values: number[];
  empty?: React.ReactNode;
}) {
  const chartRef = useRef<ChartJS<"line">>(null);

  useEffect(() => {
    const chart = chartRef.current;
    if (!chart) return;
    const ctx = chart.ctx;
    const gradient = ctx.createLinearGradient(0, 0, 0, 230);
    gradient.addColorStop(0, "rgba(52,211,153,0.30)");
    gradient.addColorStop(0.65, "rgba(52,211,153,0.06)");
    gradient.addColorStop(1, "rgba(52,211,153,0)");
    chart.data.datasets[0].backgroundColor = gradient;
    chart.update("none");
  }, [values]);

  if (empty && values.every((v) => v === 0)) return <div className="h-[230px]">{empty}</div>;

  const data = {
    labels,
    datasets: [
      {
        data: values,
        borderColor: "#34D399",
        borderWidth: 1.75,
        pointRadius: 0,
        pointHoverRadius: 4,
        pointHoverBackgroundColor: "#34D399",
        pointHoverBorderColor: "#0A0C0B",
        pointHoverBorderWidth: 2,
        fill: true,
        backgroundColor: "rgba(52,211,153,0.1)",
        tension: 0.34,
      },
    ],
  };

  const options: ChartOptions<"line"> = {
    responsive: true,
    maintainAspectRatio: false,
    animation: { duration: 500 },
    interaction: { mode: "index", intersect: false },
    plugins: {
      legend: { display: false },
      tooltip: {
        backgroundColor: "#0D1210",
        borderColor: "#1E2A24",
        borderWidth: 1,
        titleColor: "#8B9A93",
        bodyColor: "#E9F1ED",
        titleFont: { family: "Inter", size: 10, weight: 500 },
        bodyFont: { family: "Inter", size: 12, weight: 600 },
        padding: 10,
        displayColors: false,
        callbacks: {
          label: (ctx) => `${ctx.parsed.y} ${ctx.parsed.y === 1 ? "hit" : "hits"}`,
        },
      },
    },
    scales: {
      x: {
        grid: { display: false },
        border: { display: false },
        ticks: {
          color: "#5A6862",
          font: { family: "Inter", size: 9 },
          maxTicksLimit: 7,
        },
      },
      y: {
        beginAtZero: true,
        grid: { color: "rgba(30,42,36,0.65)" },
        border: { display: false },
        ticks: {
          color: "#5A6862",
          font: { family: "Inter", size: 9 },
          precision: 0,
          maxTicksLimit: 5,
        },
      },
    },
  };

  return (
    <div className="h-[230px]">
      <Line ref={chartRef} data={data} options={options} />
    </div>
  );
}
