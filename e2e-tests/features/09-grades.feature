@grades
Feature: Grades and exams
  As a teacher
  I want to enter exam grades and see final results computed automatically
  So that the official grade sheet is correct

  # Rule: final = 40% continuous assessment average + 60% exam, pass with >= 10 (scale 0-20)

  Background:
    Given I am signed in as "professor"
    And I am on the "Avaliações e exames" screen

  @smoke @TC-GRD-001
  Scenario Outline: Final grade and result are computed from the exam grade (<exam>)
    When I enter the grade "<exam>" in "Exame" for "Abdul Gafur Omar Amade"
    Then the grade row of "Abdul Gafur Omar Amade" should show "<final>"
    And the grade row of "Abdul Gafur Omar Amade" should show "<result>"

    Examples:
      | exam | final | result    |
      | 15   | 14,2  | Aprovado  |
      | 20   | 17,2  | Aprovado  |
      | 2    | 6,4   | Reprovado |

  @TC-GRD-002
  Scenario: Students without exam grade are awaiting the exam
    Then the grade row of "Abel Nhantumbo" should show "Aguarda exame"

  @TC-GRD-003
  Scenario: Saving grades confirms success
    When I enter the grade "12" in "Exame" for "Abel Nhantumbo"
    And I click the button "Guardar notas"
    Then I should see the notification "Notas guardadas"

  @known-defect @TC-GRD-004
  Scenario Outline: Grades outside the 0-20 scale are rejected (<value>)
    # The input currently accepts any value and computes finals above 20.
    When I enter the grade "<value>" in "Exame" for "Abdul Gafur Omar Amade"
    Then the "Exame" grade of "Abdul Gafur Omar Amade" should not be "<value>"

    Examples:
      | value |
      | 25    |
      | -3    |
