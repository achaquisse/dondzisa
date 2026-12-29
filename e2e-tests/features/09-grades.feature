@grades
Feature: Grades, exams and certificates
  As a teacher
  I want to enter the grades of each assessment of my class and see the results computed
  So that the grade sheet is correct and passed students get their certificate

  # Grades are a separator of each class: Turmas → turma → Avaliações.
  # The course Inglês has 2 written tests, 1 oral test and a final exam (50%) with resit.
  # Rule: average of each type → average of the types (continuous assessment) →
  # final = 50% continuous assessment + 50% exam (or the resit, with an exam below 10).
  # Pass with >= 10 (scale 0-20).

  Background:
    Given I am signed in as "professor"
    And I open the class "Inglês 1º Nível" on the "Avaliações" tab

  @smoke @TC-GRD-001
  Scenario Outline: Final grade and result are computed from the assessments and the exam (<exam>)
    # Written tests 12 and 14 → 13; oral 16 → continuous assessment 14,5.
    When I enter the grades of "Abdul Gafur Omar Amade":
      | 1.º Teste escrito | 12     |
      | 2.º Teste escrito | 14     |
      | Teste oral        | 16     |
      | Exame final       | <exam> |
    Then the grade row of "Abdul Gafur Omar Amade" should show "<final>"
    And the grade row of "Abdul Gafur Omar Amade" should show "<result>"

    Examples:
      | exam | final | result   |
      | 15   | 14,8  | Aprovado |
      | 20   | 17,3  | Aprovado |
      | 6    | —     | Recorrência |

  @TC-GRD-002
  Scenario: The result waits for the missing grades
    Then the grade row of "Abel Nhantumbo" should show "Em avaliação"
    When I enter the grades of "Abel Nhantumbo":
      | 1.º Teste escrito | 11 |
      | 2.º Teste escrito | 13 |
      | Teste oral        | 12 |
    Then the grade row of "Abel Nhantumbo" should show "Aguarda exame"

  @TC-GRD-003
  Scenario: Grades are saved as they are entered
    When I enter the grade "12,5" in "1.º Teste escrito" for "Abel Nhantumbo"
    And my changes are saved
    And I reload the page
    Then the "1.º Teste escrito" grade of "Abel Nhantumbo" should be "12,5"

  @TC-GRD-004
  Scenario Outline: Grades outside the 0-20 scale are not accepted (<value>)
    When I enter the grade "<value>" in "Exame final" for "Abdul Gafur Omar Amade"
    Then the "Exame final" grade of "Abdul Gafur Omar Amade" should not be "<value>"

    Examples:
      | value |
      | 25    |
      | -3    |

  @TC-GRD-005
  Scenario: A student below 10 in the exam sits the resit, which replaces the exam
    When I enter the grades of "Abel Nhantumbo":
      | 1.º Teste escrito | 12 |
      | 2.º Teste escrito | 14 |
      | Teste oral        | 16 |
      | Exame final       | 7  |
    Then the grade row of "Abel Nhantumbo" should show "Recorrência"
    # Only students with an exam below 10 take a resit grade.
    When I select the assessment "Exame de recorrência"
    Then the grade row of "Abdul Gafur Omar Amade" should show "Sem nota de exame"
    When I enter the grade "12" in "Exame de recorrência" for "Abel Nhantumbo"
    # (14,5 + 12) / 2 = 13,25
    Then the grade row of "Abel Nhantumbo" should show "13,3"
    And the grade row of "Abel Nhantumbo" should show "Aprovado"

  @TC-GRD-006
  Scenario: The grades of one student are corrected from the student panel
    When I enter the grades of "Abdul Gafur Omar Amade":
      | 1.º Teste escrito | 12 |
      | 2.º Teste escrito | 14 |
      | Teste oral        | 16 |
      | Exame final       | 15 |
    And I open the student "Abdul Gafur Omar Amade" of the class
    Then the student panel should show "Final 14,8"
    When I change the "Exame final" grade to "11" in the student panel
    # (14,5 + 11) / 2 = 12,75
    Then the student panel should show "Final 12,8"

  @TC-GRD-007
  Scenario: The grade entry follows the course's assessment plan
    Then the assessments offered should be "Teste escrito, Teste oral, Exame final, Exame de recorrência"

  @TC-GRD-008
  Scenario: A student with every grade and a pass gets a certificate
    When I enter the grades of "Abdul Gafur Omar Amade":
      | 1.º Teste escrito | 12 |
      | 2.º Teste escrito | 14 |
      | Teste oral        | 16 |
      | Exame final       | 15 |
    And I open the "Certificados" tab of the class
    Then I should see the text "Pronto a emitir"
    When I click the button "Emitir"
    And I click the button "Emitir certificado"
    Then I should see the notification "emitido"
    And I should see the button "Descarregar PDF"

  @TC-GRD-009
  Scenario: Older grade links open the class page
    When I open the URL "/grades/t1"
    Then the URL should contain "/courses/classes/t1"
    And the URL should contain "view=avaliacoes"
