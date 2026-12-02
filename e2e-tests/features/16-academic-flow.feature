@academic-flow
Feature: Academic flow in a new centre
  As the manager of a newly opened centre
  I want to set up a course, a room and a class, enrol a student and follow them until the end of the course
  So that fees, attendance, grades and reports are right from day one

  # Calendar: the app's reference date ("today" for enrolments and fees) is 1 Oct 2026.
  # The course runs for three months, from 1 Oct to 31 Dec 2026, on Tuesdays and Thursdays
  # (27 sessions). The browser clock is set after the end of the course so every session
  # can be marked.

  Background:
    Given today is "2027-01-04"
    And I am signed in as "gestor"

  @smoke @TC-FLOW-ACA-001
  Scenario: Create a new centre without students or classes
    When I create the centre "Centro E2E" in "Maputo · Sommerschield"
    Then I should see the notification "Centro criado · centro-e2e-maputo"
    And the centre "Centro E2E" should show "Maputo · Sommerschield"
    And the centre "Centro E2E" should show "0 alunos 0 turmas"

  @TC-FLOW-ACA-002
  Scenario: Associate a user to the new centre as its administrator
    Given the centre "Centro E2E" has been created
    When I give "Yolanda Mabunda" the role "Gestor principal" in the centre "Centro E2E"
    And I sign in again as "secretária"
    And I switch to the centre "Maputo · Sommerschield"
    Then the sidebar should show the signed-in user "Yolanda Mabunda" with role "Gestor principal"
    And I should see the text "Maputo · Sommerschield"
    When I click "Estudantes" in the sidebar
    Then I should see the text "0 estudantes neste centro"

  @known-defect @TC-FLOW-ACA-003
  Scenario: The dashboard greets the administrator who signed in
    # The greeting is hard-coded: "Bom dia, Américo" for everyone who is not a teacher.
    Given "secretária" manages the new centre "Centro E2E"
    When I click "Início" in the sidebar
    Then I should see the heading "Bom dia, Yolanda"

  @smoke @TC-FLOW-ACA-004
  Scenario: Create a course with 3 assessments and 1 exam, a room for 10 students and a 3-month class
    Given "secretária" manages the new centre "Centro E2E"
    When I register the course "Programação Web" with the levels "Nível único"
    Then I should see the notification "Curso guardado"
    And the course "Programação Web" should show "Sem plano de avaliação"
    When I configure the assessment plan of "Programação Web":
      | Tipo          | Quantidade | Peso |
      | Teste escrito | 3          | 40   |
      | Exame final   | 1          | 60   |
    Then I should see the notification "Plano de avaliação actualizado"
    And the course "Programação Web" should show "4 avaliações: Teste escrito 40% · Exame final 60%"
    When I register the room "Sala E2E" with a capacity of 10 students
    Then the room "Sala E2E" should show "Capacidade: 10"
    When I create the class "Turma A" with:
      | Curso          | Programação Web |
      | Professor      | Yolanda Mabunda |
      | Sala           | Sala E2E        |
      | Início da aula | 17:00           |
      | Fim da aula    | 18:30           |
      | Dias da semana | Ter · Qui       |
      | Data de início | 2026-10-01      |
      | Data de fim    | 2026-12-31      |
    Then I should see the notification "Turma criada · horário publicado"
    And the class list should show "Turma A Programação Web · Sala E2E 17:00–18:30 Ter · Qui Yolanda Mabunda Activa 01 Out 2026 – 31 Dez 2026 0/10"

  @TC-FLOW-ACA-005
  Scenario Outline: The course form records the <field>
    # The monthly tuition is the course price, charged for each month of a class.
    # The duration is only recommended: each class sets its own period.
    Given I manage the new centre "Centro E2E"
    When I open the new course form
    Then the course form should have the field "<field>"

    Examples:
      | field                       |
      | Duração recomendada (meses) |
      | Mensalidade (MZN)        |

  @smoke @TC-FLOW-ACA-006
  Scenario: Enrol a student in the class and charge the annual enrolment fee
    Given "secretária" manages the new centre "Centro E2E"
    And the course, the room and the class of the academic flow exist
    When I start enrolling the student "Lúcia" "Teste" in the class "Turma A · 17:00"
    # The student is enrolled on the first day of the class (1 Oct 2026), for 2026,
    # and pays the enrolment fee and the first monthly fee (October, 400 MTn).
    Then the review step should show "Taxa de matrícula 2026 500 MTn"
    And the review step should show "Total a pagar hoje 900 MTn"
    When I finish the registration
    Then I should see the notification "Estudante matriculado em 2026 · 900 MTn pagos"
    And the class list should show "Turma A Programação Web · Sala E2E 17:00–18:30 Ter · Qui Yolanda Mabunda Activa 01 Out 2026 – 31 Dez 2026 1/10"
    When I open the report "Inscrições" from "2026-10" to "2026-12"
    Then the report should show "Taxas de inscrição 500 MTn 1 × 500 MTn"

  @TC-FLOW-ACA-007
  Scenario: Three monthly fees are generated for the months of the course
    # One fee per month of the class period (1 Oct – 31 Dec 2026), generated at enrolment.
    Given "secretária" manages the new centre "Centro E2E"
    And the course, the room and the class of the academic flow exist
    And the student of the academic flow is enrolled in its class
    When I open the fees of "Lúcia Teste"
    Then the monthly fees of "Lúcia Teste" should be "Mensalidade de Outubro, Mensalidade de Novembro, Mensalidade de Dezembro"

  @TC-FLOW-ACA-008
  Scenario: Pay the monthly fees one by one
    # The first month is collected with the enrolment; November and December are due
    # later and can be paid in advance.
    Given "secretária" manages the new centre "Centro E2E"
    And the course, the room and the class of the academic flow exist
    And the student of the academic flow is enrolled in its class
    When I open the fees of "Lúcia Teste"
    Then "Lúcia Teste" should have 2 monthly fees to pay
    When I pay the monthly fees of "Lúcia Teste" one by one
    Then "Lúcia Teste" should have 0 monthly fees to pay
    And every monthly fee of "Lúcia Teste" should be paid

  @TC-FLOW-ACA-009
  Scenario: Record attendance for every class session
    Given "secretária" manages the new centre "Centro E2E"
    And the course, the room and the class of the academic flow exist
    And the student of the academic flow is enrolled in its class
    When I open the attendance of the class "Turma A"
    And I record the attendance of "Lúcia Teste" for every class session, absent on "2026-10-13, 2026-11-19"
    Then 27 class sessions should have been recorded, from "2026-10-01" to "2026-12-31"
    When I reload the page
    And I open the class attendance report
    Then the attendance report should show "27 aulas até hoje"
    And the attendance report should show "27 Aulas dadas 27 Aulas com marcações 0 Estudantes em risco"
    And the attendance report should show "92,6% Assiduidade da turma"
    And the attendance report should show "Lúcia Teste 25 0 0 2 92,6%"

  @known-defect @TC-FLOW-ACA-010
  Scenario: The attendance screen shows the roster of the centre's class
    # Without a class in the URL the app falls back to the demo class id "t1", so the
    # first class of a new centre is shown with "0 estudantes" until it is clicked.
    Given "secretária" manages the new centre "Centro E2E"
    And the course, the room and the class of the academic flow exist
    And the student of the academic flow is enrolled in its class
    When I open the attendance screen
    Then I should see "Lúcia Teste" in the attendance roster

  @TC-FLOW-ACA-011
  Scenario: Record the assessments and the exam and get the final grade
    # final = 40% average of the assessments + 60% exam = 0.4 × 14 + 0.6 × 15 = 14.6
    Given "secretária" manages the new centre "Centro E2E"
    And the course, the room and the class of the academic flow exist
    And the student of the academic flow is enrolled in its class
    When I open the grades of the class "Turma A"
    And I enter the grades of "Lúcia Teste":
      | Teste 1  | 12 |
      | Teste 2  | 14 |
      | Trabalho | 16 |
      | Exame    | 15 |
    Then the grade row of "Lúcia Teste" should show "14,6"
    And the grade row of "Lúcia Teste" should show "Aprovado"
    When I click the button "Guardar notas"
    Then I should see the notification "Notas guardadas"
    When my changes are saved
    And I reload the page
    Then the grade row of "Lúcia Teste" should show "14,6"

  @known-defect @TC-FLOW-ACA-012
  Scenario: A newly enrolled student has no grades yet
    # New students get made-up continuous-assessment grades (10, 14, 13).
    Given "secretária" manages the new centre "Centro E2E"
    And the course, the room and the class of the academic flow exist
    And the student of the academic flow is enrolled in its class
    When I open the grades of the class "Turma A"
    Then the "Teste 1" grade of "Lúcia Teste" should be empty
    And the "Teste 2" grade of "Lúcia Teste" should be empty
    And the "Trabalho" grade of "Lúcia Teste" should be empty

  @known-defect @TC-FLOW-ACA-013
  Scenario: The grade sheet follows the course assessment plan
    # The columns are fixed (Teste 1, Teste 2, Trabalho, Exame) whatever the plan says.
    Given "secretária" manages the new centre "Centro E2E"
    And the course, the room and the class of the academic flow exist
    And the student of the academic flow is enrolled in its class
    When I open the grades of the class "Turma A"
    Then the grade sheet should show the columns "Teste escrito 1, Teste escrito 2, Teste escrito 3, Exame final"

  @TC-FLOW-ACA-014
  Scenario: Reports reflect the enrolment, the attendance and the grades
    Given "secretária" manages the new centre "Centro E2E"
    And the course, the room and the class of the academic flow exist
    And the student of the academic flow is enrolled in its class
    When I open the attendance of the class "Turma A"
    And I record the attendance of "Lúcia Teste" for every class session, absent on "2026-10-13, 2026-11-19"
    And I open the grades of the class "Turma A"
    And I enter the grades of "Lúcia Teste":
      | Teste 1  | 12 |
      | Teste 2  | 14 |
      | Trabalho | 16 |
      | Exame    | 15 |
    And I click the button "Guardar notas"
    And I open the report "Académico" from "2026-10" to "2026-12"
    Then the report should show "Presença média 92,6%"
    And the report should show "Presença por turma Turma A · 17:00 93%"
    And the report should show "Taxa de aprovação 100%"
    And the report should show "Média de frequência 14 Escala 0–20"
    When I open the report "Inscrições" from "2026-10" to "2026-12"
    Then the report should show "Taxas de inscrição 500 MTn 1 × 500 MTn"
    And the report should show "Turma A · 17:00 1"
    When I open the report "Facturação" from "2026-10" to "2026-12"
    Then the report should show "Receita por curso Programação Web"

  @known-defect @TC-FLOW-ACA-015
  Scenario: The enrolment report counts the student as a new enrolment
    # A first-time student shows up as "Re-inscrições 1 · Alunos que voltaram", and a
    # student without a gender is counted as male.
    Given "secretária" manages the new centre "Centro E2E"
    And the course, the room and the class of the academic flow exist
    And the student of the academic flow is enrolled in its class
    When I open the report "Inscrições" from "2026-10" to "2026-12"
    Then the report should show "Novas inscrições 1"
    And the report should show "Re-inscrições 0"
    And the report should not show "100% M"
