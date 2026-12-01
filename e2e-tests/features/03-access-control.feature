@rbac
Feature: Role-based access control
  As the centre manager
  I want each role to only reach the screens it is entitled to
  So that financial and administrative data stays protected

  @smoke @TC-RBAC-001
  Scenario: Teacher only sees academic menu entries
    Given I am signed in as "professor"
    Then the sidebar menu should contain exactly:
      | Início      |
      | Inscrições  |
      | Presenças   |
      | Avaliações  |
      | Turmas      |

  @TC-RBAC-002
  Scenario Outline: Teacher is redirected away from restricted screens (<path>)
    Given I am signed in as "professor"
    When I open the URL "<path>"
    Then I should be on the "Painel" screen

    Examples:
      | path                |
      | /payments           |
      | /expenses           |
      | /reports            |
      | /settings           |
      | /settings/audit     |

  @TC-RBAC-003
  Scenario: Teacher dashboard hides financial indicators
    Given I am signed in as "professor"
    Then I should not see the text "Receita de Setembro"
    And I should not see the text "Despesas de Setembro"
    And I should not see the button "Novo estudante"
    And I should not see the button "Novo"

  @TC-RBAC-004
  Scenario: Manager has access to every module
    Given I am signed in as "gestor"
    Then the sidebar menu should contain exactly:
      | Início       |
      | Inscrições   |
      | Mensalidades |
      | Presenças    |
      | Avaliações   |
      | Turmas       |
      | Despesas     |
      | Relatórios   |
      | Definições   |

  @known-defect @TC-RBAC-005
  Scenario Outline: Secretary role cannot reach screens its permissions deny (<path>)
    # Seed role "Secretaria" has rep:none and set:none, but the app maps every non-teacher to "gestor".
    Given I am signed in as "secretária"
    When I open the URL "<path>"
    Then I should be on the "Painel" screen

    Examples:
      | path      |
      | /reports  |
      | /settings |
