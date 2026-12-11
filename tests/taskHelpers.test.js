import { describe, it, expect } from "vitest";
import { validateTask, sortTasksByDeadline } from "../src/utils/taskHelpers.js";

function getLocalDateWithOffset(daysOffset) {
  const date = new Date();
  date.setDate(date.getDate() + daysOffset);
  return date.toLocaleDateString("en-CA"); // формат YYYY-MM-DD
}

describe("SmartTasker — валідація та сортування завдань (Варіант 3)", () => {
  // 1. Правильні дані: дедлайн сьогодні
  it("validateTask_DeadlineToday_ReturnsTrue", () => {
    // Arrange
    const task = {
      title: "Здати практичну роботу",
      deadline: getLocalDateWithOffset(0),
    };

    // Act
    const result = validateTask(task);

    // Assert
    expect(result.isValid).toBe(true);
    expect(result.error).toBeNull();
  });

  // 2. Правильні дані: дедлайн завтра
  it("validateTask_DeadlineTomorrow_ReturnsTrue", () => {
    // Arrange
    const task = {
      title: "Підготувати презентацію",
      deadline: getLocalDateWithOffset(1),
    };

    // Act
    const result = validateTask(task);

    // Assert
    expect(result.isValid).toBe(true);
    expect(result.error).toBeNull();
  });

  // 3. Неправильні дані (крайовий випадок): назва з самих пробілів
  it("validateTask_WhitespaceOnlyTitle_ReturnsFalse", () => {
    // Arrange
    const task = {
      title: "     ",
      deadline: getLocalDateWithOffset(1),
    };

    // Act
    const result = validateTask(task);

    // Assert
    expect(result.isValid).toBe(false);
    expect(result.error).toBeTruthy();
  });

  // 4. Неправильні дані (крайовий випадок): дедлайн учора
  it("validateTask_DeadlineYesterday_ReturnsFalse", () => {
    // Arrange
    const task = {
      title: "Прострочене завдання",
      deadline: getLocalDateWithOffset(-1),
    };

    // Act
    const result = validateTask(task);

    // Assert
    expect(result.isValid).toBe(false);
    expect(result.error).toBeTruthy();
  });

  // 5. Тест сортування: завдання з найближчим дедлайном перше
  it("sortTasksByDeadline_ThreeTasks_NearestDeadlineFirst", () => {
    // Arrange
    const tasks = [
      { id: 1, title: "Через тиждень", deadline: getLocalDateWithOffset(7) },
      { id: 2, title: "Сьогодні", deadline: getLocalDateWithOffset(0) },
      { id: 3, title: "Завтра", deadline: getLocalDateWithOffset(1) },
    ];

    // Act
    const sorted = sortTasksByDeadline(tasks);

    // Assert
    expect(sorted[0].title).toBe("Сьогодні");
    expect(sorted[1].title).toBe("Завтра");
    expect(sorted[2].title).toBe("Через тиждень");
  });
});