import { describe, expect, it } from "vitest";
import {
  buildChartModelFromPayload,
  parseCalendarYear,
} from "./datasetChartData";

describe("parseCalendarYear", () => {
  it("parses numeric years including pre-1900", () => {
    expect(parseCalendarYear(2014)).toBe(2014);
    expect(parseCalendarYear(1897)).toBe(1897);
    expect(parseCalendarYear("1897")).toBe(1897);
  });

  it("extracts years from period labels", () => {
    expect(parseCalendarYear("2016 წლის ივნისი")).toBe(2016);
    expect(parseCalendarYear("June, 2016")).toBe(2016);
    expect(parseCalendarYear("July, 2023")).toBe(2023);
  });

  it("returns null for non-years", () => {
    expect(parseCalendarYear("not a year")).toBeNull();
    expect(parseCalendarYear("")).toBeNull();
    expect(parseCalendarYear(null)).toBeNull();
  });
});

describe("buildChartModelFromPayload", () => {
  const metadata = {
    name: "Internet use by Age (%)",
    metadata: {
      title: "ინტერნეტის გამოყენება ასაკის მიხედვით (%)",
      variables: [
        {
          code: "Age",
          text: "ასაკი",
          values: ["0", "1"],
          valueTexts: ["6-12", "სულ"],
          time: false,
        },
        {
          code: "Year",
          text: "წელი",
          values: ["0", "1", "2", "3"],
          valueTexts: [
            "2014",
            "2015",
            "2016 წლის ივნისი",
            "2016 წლის ივლისი",
          ],
          time: false,
        },
        {
          code: "Gender",
          text: "სქესი",
          values: ["0", "1"],
          valueTexts: ["ქალი", "კაცი"],
          time: false,
        },
      ],
    },
  };

  it("keeps ICT period-label years on the chart", () => {
    const model = buildChartModelFromPayload({
      metadata,
      data: {
        title: "ინტერნეტის გამოყენება ასაკის მიხედვით (%)",
        dimensions: ["Year", "Age", "Gender"],
        categories: ["ქალი", "კაცი"],
        data: [
          { year: 2014, ქალი: 59, კაცი: 65 },
          { year: 2015, ქალი: 60, კაცი: 59 },
          { year: "2016 წლის ივნისი", ქალი: 71, კაცი: 74 },
        ],
        metadata: { filtered: true },
      },
    });

    expect(model.seriesKeys).toEqual(["ქალი", "კაცი"]);
    expect(model.chartData.map((row) => row.year)).toEqual([2014, 2015, 2016]);
    expect(model.chartData[2]).toMatchObject({ ქალი: 71, კაცი: 74 });
  });

  it("keeps multiple rows that share a calendar year", () => {
    const model = buildChartModelFromPayload({
      metadata,
      data: {
        title: "ინტერნეტის გამოყენება ასაკის მიხედვით (%)",
        dimensions: ["Year", "Age", "Gender"],
        categories: ["ქალი", "კაცი"],
        data: [
          { year: "2016 წლის ივნისი", ქალი: 71, კაცი: 74 },
          { year: "2016 წლის ივლისი", ქალი: 80, კაცი: 81 },
        ],
        metadata: { filtered: true },
      },
    });

    expect(model.chartData).toHaveLength(2);
    expect(model.chartData.map((row) => row.year)).toEqual([2016, 2016]);
    expect(model.chartData[0].ქალი).toBe(71);
    expect(model.chartData[1].ქალი).toBe(80);
  });

  it("keeps historical pre-2000 years", () => {
    const model = buildChartModelFromPayload({
      metadata: {
        metadata: {
          title: "Population",
          variables: [
            {
              code: "Year",
              text: "Year",
              values: ["0", "1", "2"],
              valueTexts: ["1897", "2000", "2026"],
              time: true,
            },
            {
              code: "Gender",
              text: "Gender",
              values: ["0", "1"],
              valueTexts: ["Female", "Male"],
              time: false,
            },
          ],
        },
      },
      data: {
        title: "Population",
        dimensions: ["Year", "Gender"],
        categories: ["Female", "Male"],
        data: [
          { year: "1897", Female: 1, Male: 2 },
          { year: 2000, Female: 3, Male: 4 },
          { year: 2026, Female: 5, Male: 6 },
        ],
      },
    });

    expect(model.chartData.map((row) => row.year)).toEqual([1897, 2000, 2026]);
  });
});
