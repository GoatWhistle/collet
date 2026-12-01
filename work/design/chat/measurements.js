export const runs = [[11, 8], [12, 9], [13, 10]];
export const averages = [0, 1].map(column => runs.reduce((sum, row) => sum + row[column], 0) / runs.length);
export const fileName = "runs.csv";
export const comparison = "Вариант B быстрее на " + (averages[0] - averages[1]) + " секунды.";
