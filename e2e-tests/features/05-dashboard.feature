@dashboard
Feature: Home modules
  As a centre manager
  I want every module on the home page, flagged when it needs action
  So that I can act on what matters today

  @smoke @TC-DASH-001
  Scenario: Manager sees every module and what needs attention
    Given I am signed in as "gestor"
    Then I should see the dashboard cards:
      | Inscrições   |
      | Mensalidades |
      | Presenças    |
      | Avaliações   |
      | Certificados |
      | Turmas       |
      | Despesas     |
      | Relatórios   |
      | Definições   |
    And I should see the text "módulos precisam da sua atenção"

  @TC-DASH-002
  Scenario: Quick action opens the new student wizard
    Given I am signed in as "gestor"
    When I create a new "Estudante"
    Then I should be on the URL "/students/new"
    And I should see the text "Passo 1 de 5"

  @known-defect @TC-DASH-003
  Scenario: Greeting addresses the signed-in user
    # The greeting is hard-coded to "Américo" for every non-teacher user.
    Given I am signed in as "secretária"
    Then I should see the heading "Bom dia, Yolanda"
