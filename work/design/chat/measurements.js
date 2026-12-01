const unit = new Intl.NumberFormat("ru", { style: "unit", unit: "second", unitDisplay: "short" });

export const runs = [[11, 8], [12, 9], [13, 10]];
export const averages = [0, 1].map(column => runs.reduce((sum, row) => sum + row[column], 0) / runs.length);
export const fileName = "runs.csv";
export const seconds = value => unit.format(value);
export const comparison = "Вариант B быстрее: в среднем " + seconds(averages[1]) + " против " + seconds(averages[0]) + " у варианта A.";
