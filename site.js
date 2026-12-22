// Your details. They appear in the footer of every page.
const STUDENT_NAME = "Abishek VM";
const STUDENT_ROLL = "CB.PS.I5DAS23119";

document.querySelectorAll("[data-student]").forEach((el) => {
  el.textContent = `Made by ${STUDENT_NAME} (${STUDENT_ROLL})`;
});
