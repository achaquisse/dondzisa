@students
Feature: Student directory
  As a secretary
  I want to browse, filter, sort and open student records
  So that I can quickly answer questions from students and guardians

  Background:
    Given I am signed in as "secretária"
    And I am on the "Estudantes" screen

  @smoke @TC-STU-001
  Scenario: Student list is paginated
    Then I should see the text "16 estudantes neste centro"
    And I should see 16 student rows
    And I should see the text "A mostrar 1–16 de 16"
    When I show "10 por página"
    Then I should see 10 student rows
    And I should see the text "A mostrar 1–10 de 16"
    When I go to the next page of the list
    Then I should see 6 student rows
    And I should see the text "A mostrar 11–16 de 16"

  @TC-STU-002
  Scenario Outline: Filtering students by payment status (<status>)
    When I filter students by status "<status>"
    Then I should see <count> student rows
    And every student row should show the status "<label>"

    Examples:
      | status      | count | label      |
      | Em atraso   | 6     | Em atraso  |
      | Desistentes | 1     | Desistente |

  @TC-STU-003
  Scenario: Filtering students by class
    When I select the class "Admissão · Matemática · 13:00" in the students filter
    Then every student row should mention "Admissão · Matemática"

  @TC-STU-004
  Scenario: Changing the page size shows more rows
    When I change the page size to "25 por página"
    Then I should see 16 student rows
    And I should see the text "A mostrar 1–16 de 16"

  @TC-STU-005
  Scenario: Sorting students by name descending
    When I sort the students by "Estudante"
    Then the first student row should be "Yuri de Alberto Tembe"
    And the URL should contain "dir.stu=desc"

  @smoke @TC-STU-006
  Scenario: Opening a student profile shows personal data and tabs
    When I open the student "Abel Nhantumbo"
    Then I should see the student profile of "Abel Nhantumbo"
    And I should see the text "STU00762"
    And I should see the profile tabs:
      | Resumo      |
      | Pagamentos  |
      | Presenças   |
      | Avaliações  |
      | Documentos  |
    And I should see the text "Aprovado · 12,9"
    And I should not see the text "Não foi possível carregar todos os dados do perfil."
    And the URL should contain "/students/s2"

  @TC-STU-007
  Scenario: Closing the student profile returns to the list URL
    When I open the student "Abel Nhantumbo"
    And I close the student profile
    Then I should be on the URL "/students"
    And I should not see the text "Perfil do estudante"

  @TC-STU-008
  Scenario: The grades tab tells current classes from finished ones
    When I open the student "Abel Nhantumbo"
    And I click the button "Avaliações"
    Then I should see the text "Activa · 2026-06-22 – 2026-10-30"
    And I should see the text "Concluída · 2026-02-09 – 2026-06-05"
    And I should not see the text "Activa · 2026-02-09 – 2026-06-05"
