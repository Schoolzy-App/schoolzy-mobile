import type { ClassworkKind } from "@/types/api";

export type ClassworkRoute = {
  screen: "StudentHomework" | "StudentMaterial" | "StudentExam";
  params: { id: number; title?: string };
};

/**
 * Where a homework, exam or material opens, from any list (To-do, Home,
 * Subject, Calendar, notifications). One place, so every list agrees.
 */
export function classworkRoute(kind: ClassworkKind, id: number, title?: string): ClassworkRoute | null {
  switch (kind) {
    case "homework":
      return { screen: "StudentHomework", params: { id, title } };
    case "material":
      return { screen: "StudentMaterial", params: { id, title } };
    case "exam":
      return { screen: "StudentExam", params: { id, title } };
    default:
      return null;
  }
}
