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

  @TC-EXP-005
  Scenario Outline: The history of a category lists its expenses (<screen>)
    When I open the history of the category "Renda e instalações" from "<path>"
    Then the category history should list 8 expenses like "Renda das instalações"

    Examples:
      | screen   | path          |
      | expenses | /expenses     |
      | reports  | /reports/desp |

  @TC-EXP-006
  Scenario: The summary moves between months and longer periods
    Then I should see the text "Outubro 2026"
    And I should see the text "Mês corrente"
    When I click the button "Ir para Setembro 2026"
    Then I should see the text "Total do mês"
    And the URL should contain "month=2026-09"
    When I click the button "Ir para Agosto 2026"
    Then the URL should contain "month=2026-08"
    When I click the button "Voltar ao mês corrente"
    Then I should be on the URL "/expenses"
    When I click the button "Ir para Novembro 2026"
    Then the expenses screen should show "despesas recorrentes previstas"
    When I click the button "Últimos 3 meses"
    Then the URL should contain "month=2026-08&until=2026-10"
    And I should see the text "Ago – Out 2026"
    And I should see the text "Total do período"
    When I click the button "Ir para Mai – Jul 2026"
    Then the URL should contain "month=2026-05&until=2026-07"
    When I click the button "Ano 2025"
    And I click the button "Ir para Ano 2026"
    Then the URL should contain "month=2026-01&until=2026-12"

  @TC-EXP-007
  Scenario: The new expense form only offers what the app really does
    When I open the new expense form
    Then I should not see the text "Ler recibo"
    And I should not see the text "Anexar documentos"
