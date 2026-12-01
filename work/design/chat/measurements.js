const unit = new Intl.NumberFormat("ru", { style: "unit", unit: "second", unitDisplay: "short" });
const spokenUnit = new Intl.NumberFormat("ru", { style: "unit", unit: "second", unitDisplay: "long" });
const spokenPercent = new Intl.NumberFormat("ru", { style: "unit", unit: "percent", unitDisplay: "long" });
const glue = text => text.replace(/ /g, " ");
const number = value => Number(value.replace(",", "."));

export const runs = [[11, 8], [12, 9], [13, 10]];
export const averages = [0, 1].map(column => runs.reduce((sum, row) => sum + row[column], 0) / runs.length);
export const fileName = "runs.csv";
export const seconds = value => glue(unit.format(value));
export const comparison = "Вариант B быстрее: в среднем " + seconds(averages[1]) + " против " + seconds(averages[0]) + " у варианта A.";

export function spoken(text) {
  return text
    .replace(/(\d+(?:,\d+)?)[\s ]?с(?![\p{L}])/gu, (_, value) => spokenUnit.format(number(value)))
    .replace(/(\d+(?:,\d+)?)[\s ]?%/gu, (_, value) => spokenPercent.format(number(value)))
    .replace(/(?<![\p{L}])[AА](?![\p{L}])/gu, "а")
    .replace(/(?<![\p{L}])[BБ](?![\p{L}])/gu, "бэ")
    .replace(/[–]/g, " до ")
    .replace(/\s+([,.;:!?»])/g, "$1")
    .replace(/\s+/g, " ")
    .trim();
}
