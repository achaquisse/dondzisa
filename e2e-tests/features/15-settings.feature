@settings
Feature: Settings
  As the centre manager
  I want to manage who has access to my centre
  So that people who leave no longer reach its data

  Background:
    Given I am signed in as "gestor"
    When I open the URL "/settings"

  @TC-SET-001
  Scenario: Removing a user from the centre asks for confirmation first
    When I click the button "Remover Olívia Alejo do centro"
    Then I should see the text "Remover utilizador do centro?"
    And I should see the text "2 turmas ficam sem professor:"
    When I click the button "Cancelar"
    Then I should see the button "Remover Olívia Alejo do centro"
    When I click the button "Remover Olívia Alejo do centro"
    And I click the button "Remover do centro"
    Then I should see the notification "Olívia Alejo foi removido de Omniscience School · 2 turmas ficaram sem professor"
    And I should not see the button "Remover Olívia Alejo do centro"
    When my changes are saved
    And I open the URL "/courses"
    Then I should see the text "Sem professor"

  @TC-SET-002
  Scenario: Managers cannot remove themselves
    Then I should not see the button "Remover Américo Chaquisse do centro"
