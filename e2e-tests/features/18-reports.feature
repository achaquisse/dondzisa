@reports
Feature: Report periods
  As a centre manager
  I want the reports to follow the calendar
  So that I can look at this year, at others and at the months ahead

  # The demonstration describes 1 Oct 2026.

  Background:
    Given I am signed in as "gestor"

  @TC-REP-001
  Scenario: The billing report opens on the last six months
    When I open the URL "/reports"
    Then the report should show "Mai – Out 2026"
    And the report should show "Receita total"
    And the report should not show "Receita prevista"

  @TC-REP-002
  Scenario Outline: The billing report of "<preset>"
    When I open the URL "/reports"
    And I choose the report period "<preset>"
    Then the report should show "<range>"
    And the URL should contain "<url>"

    Examples:
      | preset           | range               | url                     |
      | Este mês         | Out 2026            | from=2026-10&to=2026-10 |
      | Últimos 12 meses | Nov 2025 – Out 2026 | from=2025-11&to=2026-10 |
      | Ano 2026         | Jan – Dez 2026      | from=2026-01&to=2026-12 |
      | Ano 2025         | Jan – Dez 2025      | from=2025-01&to=2025-12 |

  @TC-REP-003
  Scenario: The next six months show what is expected
    When I open the URL "/reports"
    And I choose the report period "Próximos 6 meses"
    Then the report should show "Nov 2026 – Abr 2027"
    And the report should show "Receita prevista"
    And the report should show "Despesas previstas"
    And the report should show "Resultado previsto"
    And the report should show "Mais claro: previsto"
    And the report should not show "Receita total"
