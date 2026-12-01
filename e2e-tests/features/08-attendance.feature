@attendance
Feature: Class attendance
  As a teacher
  I want to record attendance for each class session
  So that attendance rates are accurate and absences are visible

  Background:
    Given I am signed in as "professor"
    And I am on the "Presenças" screen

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
  Scenario: Switching class updates the roster and the URL
    When I select the class card "Inglês 2º Nível" scheduled "Ter · Qui · 09:20"
    Then the URL should contain "/attendance/t2"
    And I should see the text "Inglês 2º Nível · 09:20–10:30"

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
