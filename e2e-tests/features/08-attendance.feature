@attendance
Feature: Class attendance
  As a teacher
  I want to record attendance for each class session in the class page
  So that attendance rates are accurate and absences are visible

  # Attendance is a separator of each class: Turmas → turma → Presenças.

  Background:
    Given I am signed in as "professor"
    And I open the class "Inglês 1º Nível" on the "Presenças" tab

  @smoke @TC-ATT-001
  Scenario: Nothing is marked by default and marks are saved immediately
    Then the attendance counter "Por marcar" should be 6
    And the attendance counter "Presentes" should be 0
    When I click the button "Todos presentes"
    Then the attendance counter "Presentes" should be 6
    And the attendance counter "Por marcar" should be 0
    When my changes are saved
    And I reload the page
    Then the attendance counter "Presentes" should be 6

  @TC-ATT-002
  Scenario: A mark can be changed and cleared again
    When I mark "Abel Nhantumbo" as "F"
    Then the attendance counter "Faltas" should be 1
    And the attendance counter "Por marcar" should be 5
    When I mark "Abel Nhantumbo" as "F"
    Then the attendance counter "Faltas" should be 0
    And the attendance counter "Por marcar" should be 6

  @TC-ATT-003
  Scenario: Switching class keeps the attendance separator and updates the URL
    When I switch to the class "Inglês 2º Nível" at "09:20"
    Then the URL should contain "/courses/classes/t2"
    And the URL should contain "view=presencas"
    And I should see the heading "Inglês 2º Nível"

  @TC-ATT-004
  Scenario: Each session keeps its own marks
    When I click the button "Todos presentes"
    And I go to the previous class session
    Then the URL should contain "date="
    And the attendance counter "Por marcar" should be 6
    When I go to the next class session
    Then the attendance counter "Presentes" should be 6

  @TC-ATT-005
  Scenario: Class and individual attendance reports
    When I mark "Abel Nhantumbo" as "P"
    And I click the button "Relatório da turma"
    Then I should see the text "Assiduidade da turma"
    And I should see the text "Presenças por aula"
    When I open "Abel Nhantumbo" in the class report
    Then I should see the text "Assiduidade individual"
    And I should see the text "Assiduidade por mês"

  @TC-ATT-006
  Scenario: The attendance of one student is corrected from the student panel
    # The class ended on 30 Oct 2026, its last session.
    When I open the "Estudantes" tab of the class
    And I open the student "Abel Nhantumbo" of the class
    And I open the "Presenças" section of the student panel
    And I mark the session "Sexta-feira, 30 Out 2026" as "F" in the student panel
    Then the student panel should show "Presença 0%"
    When I mark the session "Sexta-feira, 30 Out 2026" as "P" in the student panel
    Then the student panel should show "Presença 100%"

  @TC-ATT-007
  Scenario: Older attendance links open the class page
    When I open the URL "/attendance/t1"
    Then the URL should contain "/courses/classes/t1"
    And the URL should contain "view=presencas"
    And I should see the heading "Inglês 1º Nível"
