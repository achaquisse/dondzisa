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

  @TC-SET-003
  Scenario: A teacher is given classes before accepting the invitation
    Then I should see the text "Enviado a 28 Set 2026"
    And I should not see the text "expira"
    When I invite "nova.prof@example.com" as a teacher of "Inglês 1º Nível · 07:00"
    Then I should see the notification "Convite criado para nova.prof@example.com · 1 turma atribuída"
    And I should see today's date after "Criado a"
    When my changes are saved
    And I open the URL "/courses"
    Then I should see the text "nova.prof@example.com"

  @TC-SET-004
  Scenario: A manager with classes is a teacher as well
    Then I should see the text "Último login: 01 Out 2026"
    When I assign the class "Inglês 1º Nível · 07:00" to "Américo Chaquisse"
    Then I should see the notification "1 alteração guardada"
    And the sidebar should show the signed-in user "Américo Chaquisse" with role "Gestor principal · Professor"
    When my changes are saved
    And I open the URL "/courses"
    And I click the button "As minhas turmas"
    Then I should see 1 class

  @TC-SET-005
  Scenario: The profile of a user lists only the centres they have access to
    When I open the access of the user "Valter Xirinda"
    Then the user should have access to the centres "omniscience-matola, omniscience-maputo"
    When I give the user the role "Sem acesso" in the centre "omniscience-maputo"
    Then I should see the notification "Acesso actualizado"
    And the user should have access to the centres "omniscience-matola"

  @TC-SET-006
  Scenario: An invitation is emailed once the centre can send emails
    When I invite "nova.prof@example.com" as a teacher of "Inglês 1º Nível · 07:00"
    Then I should see the notification "email não enviado: este centro ainda não tem o envio de emails configurado"
    And I should see the text "email não enviado"
    When the platform administration sets up the email of the centre
    And I click the button "Enviar por email"
    Then I should see the notification "Convite enviado para nova.prof@example.com"
    And I should see today's date after "Enviado a"
    And I should not see the text "email não enviado"
