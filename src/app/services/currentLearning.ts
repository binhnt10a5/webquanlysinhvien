import type { SemesterDTO } from "./api";

export interface LearningClass {
  maLHP: string;
  maHK: string;
  maMH?: string;
  tenMH: string;
}
export interface CurrentLearning {
  semester: SemesterDTO | null;
  classes: LearningClass[];
  warning: string | null;
}
export function learningSemesterLabel(semester: SemesterDTO | null): string {
  if (!semester) return "Chưa xác định học kỳ hiện tại";
  const name = semester.name || semester.code;
  return semester.academicYear && !name.includes(semester.academicYear)
    ? `${name} · Năm học ${semester.academicYear}` : name;
}
