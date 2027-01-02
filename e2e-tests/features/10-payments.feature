@payments
Feature: Tuition fee payments
  As a secretary
  I want to register tuition payments and issue receipts
  So that the centre's receivables are always up to date

  Background:
    Given I am signed in as "secretária"
    And I am on the "Mensalidades" screen

  @smoke @TC-PAY-001
  Scenario: Register an overdue payment and issue a receipt
    # Default period: the whole of 2026 (tuition follows each class period).
    Then the payments tab "Em atraso" should show 14
    When I pay the first overdue fee of "Abdul Gafur Omar Amade"
    Then I should see the notification "Pagamento registado · Recibo Nº"
    And I should see the receipt for "Abdul Gafur Omar Amade" paid
    When I close the receipt
    Then the payments tab "Em atraso" should show 13
    And the payments tab "Pagas" should show 44

  @TC-PAY-002
  Scenario: Closing the payment dialog without confirming changes nothing
    When I open the payment dialog for the first overdue fee
    And I close the dialog
    Then the payments tab "Em atraso" should show 14

  @TC-PAY-003
  Scenario: Searching fees by student name
    When I search fees for "Abdul"
    Then the URL should contain "q=Abdul"
    # "Todas" is the default tab: 2 overdue and 3 coming fees.
    And I should see 5 fees to pay

  @TC-PAY-004
  Scenario: Search without matches shows an empty state
    When I search fees for "zzzz-no-match"
    Then I should see the text "Nenhuma mensalidade encontrada para estes filtros."

  @TC-PAY-005
  Scenario Outline: Fee status tabs (<tab>)
    When I click the payments tab "<tab>"
    Then the URL should contain "<param>"

    Examples:
      | tab       | param       |
      | Em atraso | tab=late    |
      | A vencer  | tab=pending |
      | Pagas     | tab=paid    |

  @TC-PAY-006
  Scenario: Escape closes the payment receipt
    When I pay the first overdue fee of "Abdul Gafur Omar Amade"
    And I should see the receipt for "Abdul Gafur Omar Amade" paid
    And I press the key "Escape"
    Then the URL should not contain "modal=receipt"

  @TC-PAY-007
  Scenario: Cancelling an unpaid fee records who cancelled it and why
    When I search fees for "Abdul"
    Then the payments tab "Em atraso" should show 2
    When I cancel the first overdue fee of "Abdul Gafur Omar Amade" because of "Cobrança indevida"
    Then I should see the notification "Cobrança anulada"
    And the payments tab "Em atraso" should show 1
    And the payments tab "Anuladas" should show 1
    When my changes are saved
    And I reload the page
    And I click the payments tab "Anuladas"
    And I click the button "Ver motivo"
    Then I should see the text "Anulada por"
    And I should see the text "Yolanda Mabunda"
    And I should see the text "Cobrança indevida"
    And I should see today's date
    When I click the button "Repor cobrança"
    Then the payments tab "Em atraso" should show 2

  @TC-PAY-010
  Scenario: A discount reduces the fee and shows on the receipt
    When I pay the first overdue fee of "Abdul Gafur Omar Amade" and a discount of "50%" for "Bolsa de estudo"
    Then I should see the notification "desconto de 425 MTn"
    And I should see the text "50% · Bolsa de estudo"
