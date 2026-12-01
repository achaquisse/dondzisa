@expenses
Feature: Expenses
  As a centre manager
  I want to register paid expenses and debts
  So that the monthly balance reflects every outgoing payment

  Background:
    Given I am signed in as "gestor"
    And I am on the "Despesas" screen

  @smoke @TC-EXP-001
  Scenario: Register an expense that was already paid
    When I open the new expense form
    And I fill the expense description "Resmas de papel A4" and amount "1250"
    And I submit the expense form
    Then I should see the notification "Despesa registada como paga"
    And I should be on the URL "/expenses"

  @TC-EXP-002
  Scenario Outline: Expense form validation (<case>)
    When I open the new expense form
    And I fill the expense description "<description>" and amount "<amount>"
    And I submit the expense form
    Then I should see the notification "Preencha a descrição e o valor"
    And the URL should contain "modal=new-expense"

    Examples:
      | case                | description        | amount |
      | everything empty    |                    |        |
      | missing amount      | Resmas de papel A4 |        |
      | missing description |                    | 1250   |
      | zero amount         | Resmas de papel A4 | 0      |

  @TC-EXP-003
  Scenario: Register an unpaid expense as a debt
    When I open the new expense form
    And I mark the expense as unpaid
    And I fill the expense description "Manutenção da impressora" and amount "2300"
    And I submit the expense form
    Then I should see the notification "Dívida registada"

  @TC-EXP-004
  Scenario: Cancelling the expense form closes it
    When I open the new expense form
    And I click the button "Cancelar"
    Then I should be on the URL "/expenses"
