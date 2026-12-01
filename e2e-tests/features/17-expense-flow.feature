@expense-flow
Feature: Expense flow in a new centre
  As the manager of a newly opened centre
  I want to register one-off and recurring expenses in a few categories over three months
  So that the expense reports show where the money goes

  # Calendar: the app's reference date is 1 Oct 2026 and paid expenses cannot be dated
  # later than that, so the three months are August, September and October 2026.

  Background:
    Given today is "2026-10-01"
    And I am signed in as "gestor"
    And I manage the new centre "Centro E2E"

  @known-defect @TC-FLOW-EXP-001
  Scenario: Register three expense categories
    # Categories are a fixed list in the app; there is no screen to register new ones.
    When I open the expense category settings
    And I register the expense category "Licenças de software educativo"
    And I register the expense category "Formação de professores"
    And I register the expense category "Eventos e cerimónias"
    Then the expense form should offer the category "Licenças de software educativo"
    And the expense form should offer the category "Formação de professores"
    And the expense form should offer the category "Eventos e cerimónias"

  @smoke @TC-FLOW-EXP-002
  Scenario: Register one-off and recurring expenses over three months
    When I register the expenses:
      | Data       | Categoria            | Descrição                | Valor | Recorrente |
      | 2026-08-07 | Material didáctico   | Marcadores e apagadores  | 1200  | não        |
      | 2026-08-20 | Electricidade e água | Conta da EDM de Julho    | 2000  | não        |
      | 2026-09-11 | Material didáctico   | Tinteiros                | 1800  | não        |
      | 2026-09-18 | Electricidade e água | Conta da EDM de Agosto   | 2200  | não        |
      | 2026-10-01 | Renda e instalações  | Renda da sala            | 15000 | sim        |
      | 2026-10-01 | Electricidade e água | Electricidade e água     | 2500  | sim        |
    And I open the expenses tab "Todas as despesas"
    Then the expenses screen should show "Todas 6"
    And the expenses screen should show "Pagas 6"
    And the expenses screen should show "6 despesas · excluindo canceladas Total 24 700 MTn"
    When I open the expenses tab "Recorrentes"
    Then the expenses screen should show "Despesas recorrentes · 17 500 MTn por mês 2 activas"
    And the expenses screen should show "Renda da sala · Renda e instalações 15 000 MTn Mensal"
    When I open the expenses tab "Este mês"
    Then the expenses screen should show "Outubro 2026"
    And the expenses screen should show "Pago check_circle 17 500 MTn 2 despesas pagas"
    And the expenses screen should show "Novembro · previsão 17 500 MTn 2 despesas recorrentes previstas para Novembro"

  @TC-FLOW-EXP-003
  Scenario: Expense reports for the three months
    When I register the expenses:
      | Data       | Categoria            | Descrição                | Valor | Recorrente |
      | 2026-08-07 | Material didáctico   | Marcadores e apagadores  | 1200  | não        |
      | 2026-08-20 | Electricidade e água | Conta da EDM de Julho    | 2000  | não        |
      | 2026-09-11 | Material didáctico   | Tinteiros                | 1800  | não        |
      | 2026-09-18 | Electricidade e água | Conta da EDM de Agosto   | 2200  | não        |
      | 2026-10-01 | Renda e instalações  | Renda da sala            | 15000 | sim        |
      | 2026-10-01 | Electricidade e água | Electricidade e água     | 2500  | sim        |
    And I open the report "Despesas" from "2026-08" to "2026-10"
    Then the report should show "Ago – Out 2026"
    And the report should show "Total no período 24 700 MTn"
    And the report should show "Média mensal 8233 MTn 3 meses"
    And the report should show "Maior categoria Renda e instalações 15 000 MTn · 61%"
    And the report should show "Mês mais caro Outubro 17 500 MTn"
    And the report should show "Renda e instalações 61% 15 000 MTn"
    And the report should show "Electricidade e água 27% 6700 MTn"
    And the report should show "Material didáctico 12% 3000 MTn"
    And the report should show "Recorrentes · 71% 17 500 MTn Pontuais · 29% 7200 MTn"
    When I open the report "Facturação" from "2026-08" to "2026-10"
    Then the report should show "Despesas 24 700 MTn"

  @known-defect @TC-FLOW-EXP-004
  Scenario: A recurring expense started in August is generated for September and October
    # Recurring expenses only generate the next month's forecast; the months between the
    # first payment and today are never generated.
    When I register the expenses:
      | Data       | Categoria           | Descrição     | Valor | Recorrente |
      | 2026-08-05 | Renda e instalações | Renda da sala | 15000 | sim        |
    And I open the expenses tab "Todas as despesas"
    Then the expenses screen should show "Todas 3"
    And the expenses screen should show "Previstas 2"
    When I open the report "Despesas" from "2026-08" to "2026-10"
    Then the report should show "Total no período 45 000 MTn"

  @known-defect @TC-FLOW-EXP-005
  Scenario: The recurring expense card shows its last payment
    # The card says "Sem pagamentos" although the first month was registered as paid.
    When I register the expenses:
      | Data       | Categoria           | Descrição     | Valor | Recorrente |
      | 2026-10-01 | Renda e instalações | Renda da sala | 15000 | sim        |
    And I open the expenses tab "Recorrentes"
    Then the expenses screen should show "Último: 1 Out"
