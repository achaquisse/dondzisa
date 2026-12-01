@navigation
Feature: Navigation and deep links
  As a staff member
  I want reliable navigation, shareable URLs and working browser history
  So that I can move quickly between modules and share links with colleagues

  Background:
    Given I am signed in as "gestor"

  @smoke @TC-NAV-001
  Scenario Outline: Module menu navigates to "<item>"
    When I click "<item>" in the sidebar
    Then I should be on the "<item>" screen

    Examples:
      | item         |
      | Inscrições   |
      | Mensalidades |
      | Presenças    |
      | Avaliações   |
      | Turmas       |
      | Despesas     |
      | Relatórios   |
      | Definições   |
      | Início       |

  @TC-NAV-008
  Scenario: Fees are a tab of the reports module
    When I click "Relatórios" in the sidebar
    And I open the report tab "Propinas"
    Then I should be on the "Propinas" screen
    When I open the report tab "Facturação"
    Then I should be on the "Relatórios" screen

  @TC-NAV-009
  Scenario: Settings are reached from the user menu
    When I open "Definições" from the user menu
    Then I should be on the "Definições" screen

  @TC-NAV-002
  Scenario: Unknown URLs fall back to the dashboard
    When I open the URL "/this-page-does-not-exist"
    Then I should be on the "Painel" screen

  @TC-NAV-003
  Scenario: Browser back and forward buttons follow the navigation history
    When I click "Inscrições" in the sidebar
    And I click "Despesas" in the sidebar
    And I go back in the browser
    Then I should be on the "Estudantes" screen
    When I go forward in the browser
    Then I should be on the "Despesas" screen

  @TC-NAV-004
  Scenario: Deep link opens a student profile directly
    When I open the URL "/students/s2"
    Then I should see the student profile of "Abel Nhantumbo"

  @TC-NAV-005
  Scenario: List filters and sorting are reflected in the URL and restored from it
    When I open the URL "/students"
    And I filter students by status "Em atraso"
    Then the URL should contain "status=late"
    When I reload the page
    Then I should see 6 student rows
    And the URL should contain "status=late"

  @TC-NAV-006
  Scenario: Home module tile opens the monthly fees
    When I click the dashboard card "Mensalidades"
    Then I should be on the "Propinas" screen

  @known-defect @TC-NAV-007
  Scenario: Pressing Back right after navigating returns to the previous screen
    # When Back is pressed less than ~1s after a sidebar navigation, the app rewrites the URL to the
    # screen it was showing (URL sync in componentDidUpdate), so the Back press is lost.
    When I click "Inscrições" in the sidebar
    And I click "Despesas" in the sidebar
    And I immediately go back in the browser
    Then I should be on the "Estudantes" screen
