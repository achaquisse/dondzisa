@enrolment
Feature: New student enrolment wizard
  As a secretary
  I want to register a student, enrol them in a class and collect the first payment
  So that the student can start attending classes the same day

  # Enrolments are annual: until October they are for the current year (and the
  # first month of tuition is collected); from November the next year opens.
  Background:
    Given today is "2026-10-15"
    And I am signed in as "secretária"
    And I open the new student wizard

  @smoke @TC-ENR-001
  Scenario: Register a new student paying in cash
    When I skip the identity document step
    And I fill the personal data with first name "Teste" and surname "Automatizado"
    And I continue to the next wizard step
    And I continue to the next wizard step
    And I continue to the next wizard step
    Then the review step should show "Teste Automatizado"
    And the review step should show "Total a pagar hoje 1350 MTn"
    When I finish the registration
    Then I should see the notification "Estudante matriculado em 2026 · 1350 MTn pagos · recibo Nº"
    And I should see the receipt with the PDF and WhatsApp sharing options
    And searching for "Teste Automatizado" should find 1 student

  @TC-ENR-002
  Scenario: First and last names are mandatory
    When I skip the identity document step
    And I continue to the next wizard step
    Then I should see the notification "Preencha pelo menos o nome e o apelido"
    And I should see the text "Passo 2 de 5"

  @TC-ENR-003
  Scenario: The total to pay today is always visible and the receipt opens after paying
    When I skip the identity document step
    Then the wizard total to pay today should be "1350 MTn"
    When I fill the personal data with first name "Ana" and surname "Recibo"
    And I continue to the next wizard step
    Then the wizard total to pay today should be "1350 MTn"
    When I continue to the next wizard step
    And I continue to the next wizard step
    Then I should not see the text "Método de pagamento"
    When I finish the registration
    Then I should see the receipt with the PDF and WhatsApp sharing options

  @TC-ENR-004
  Scenario: Newly registered student survives a full page reload
    When I register the student "Persistido" "Reload" through the wizard
    And I reload the page
    Then searching for "Persistido Reload" should find 1 student

  @TC-ENR-005
  Scenario: Wizard step is kept in the URL and can be navigated back
    When I skip the identity document step
    Then the URL should contain "step=1"
    When I fill the personal data with first name "Back" and surname "Nav"
    And I go back one wizard step
    Then the URL should not contain "step="
    And I should see the text "Passo 1 de 5"

  @TC-ENR-006
  Scenario: Closing the wizard does not create a student
    When I skip the identity document step
    And I fill the personal data with first name "Nao" and surname "Criado"
    And I close the wizard
    Then I should be on the URL "/students"
    And searching for "Nao Criado" should find 0 students

  @TC-ENR-007
  Scenario: Photographing the identity document fills the personal data by OCR
    When I photograph the front and back of the identity document
    Then I should see the text "7 campos preenchidos por OCR"
    When I take the student profile photo
    And I continue to the next wizard step
    Then the personal data should be filled from the document
    And I should see the text "Passo 2 de 5"

  @TC-ENR-008
  Scenario: A discount on the enrolment is applied to the receipt
    When I skip the identity document step
    And I fill the personal data with first name "Bolsa" and surname "Metade"
    And I continue to the next wizard step
    And I continue to the next wizard step
    And I continue to the next wizard step
    And I apply a discount of "50%" with the reason "Bolsa de estudo"
    Then the review step should show "Total a pagar hoje 675 MTn"
    When I finish the registration
    Then I should see the notification "Estudante matriculado em 2026 · 675 MTn pagos"

  @TC-ENR-009
  Scenario: A 100% discount makes the enrolment free and needs a reason
    When I skip the identity document step
    And I fill the personal data with first name "Bolsa" and surname "Integral"
    And I continue to the next wizard step
    And I continue to the next wizard step
    And I continue to the next wizard step
    And I apply a discount of "100%" with the reason ""
    And I finish the registration
    Then I should see the notification "Indique o motivo do desconto"
    When I apply a discount of "100%" with the reason "Filho de funcionário"
    Then the review step should show "Total a pagar hoje 0 MTn"
    When I finish the registration
    Then I should see the notification "Estudante matriculado em 2026 · inscrição isenta"

  @TC-ENR-020
  Scenario: From November a new enrolment is for the next year by default
    Given today is "2026-11-16"
    And I open the new student wizard
    Then I should see the text "Nova matrícula 2027"
    When I skip the identity document step
    And I fill the personal data with first name "Ano" and surname "Seguinte"
    And I continue to the next wizard step
    And I continue to the next wizard step
    And I continue to the next wizard step
    Then the review step should show "Taxa de matrícula 2027"
    When I finish the registration
    Then I should see the notification "Estudante matriculado em 2027"

  @TC-ENR-021
  Scenario: In November the current year can still be chosen
    Given today is "2026-11-16"
    And I open the new student wizard
    When I choose the enrolment year 2026
    Then I should see the text "Nova matrícula 2026"

  @TC-ENR-022
  Scenario: An existing student is enrolled for the next year
    Given today is "2026-11-16"
    And I open the new student wizard
    When I choose to enrol an existing student
    And I pick the existing student "Abel Nhantumbo"
    And I continue to the next wizard step
    And I continue to the next wizard step
    Then the review step should show "Taxa de matrícula 2027"
    When I confirm the enrolment
    Then I should see the notification "Matrícula 2027 de Abel Nhantumbo registada"
    And I should see the text "Matriculado em"

  @TC-ENR-023
  Scenario: The enrolment is renewed from the student profile
    Given today is "2026-11-16"
    And I am on the "Estudantes" screen
    When I open the student "Abel Nhantumbo"
    And I renew the enrolment from the student profile
    Then I should see the text "Matrícula 2027 · Abel Nhantumbo"
    When I continue to the next wizard step
    And I confirm the enrolment
    Then I should see the notification "Matrícula 2027 de Abel Nhantumbo registada"

  @TC-ENR-030
  Scenario: A student is enrolled in another class from the profile and pays two monthly fees ahead
    # Same wizard as the enrolment, without the enrolment fee: class, fees to pay, receipt.
    Given today is "2026-11-16"
    And I am on the "Estudantes" screen
    When I open the student "Abel Nhantumbo"
    And I start a new class enrolment from the student profile
    Then I should see the text "Nova inscrição · Abel Nhantumbo"
    When I pick the class option "t5"
    And I continue to the next wizard step
    And I click the button "Todas"
    Then the wizard total to pay today should be "2600 MTn"
    When I confirm the class enrolment
    Then I should see the notification "Inscrito em Informática 1º Nível · 2600 MTn pagos"
    And I should see the receipt with the PDF and WhatsApp sharing options
    And I should see the text "Inscrição em Informática 1º Nível · 2 mensalidades"
