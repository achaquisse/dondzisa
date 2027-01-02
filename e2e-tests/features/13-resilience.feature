@resilience
Feature: Resilience to backend failures
  As a staff member working on unstable connections
  I want the application to recover gracefully from backend errors
  So that I never lose work or get stuck on a blank screen

  # These scenarios run against the app built in "real" API mode with a stubbed backend.
  # That app uses the real date, so the clock is set to the day the demo data describes.

  Background:
    Given today is "2026-10-01"

  @TC-RES-001
  Scenario: Backend unavailable on start-up shows a retryable error screen
    Given the backend is unavailable
    When I open the application
    And I sign in with Google as "yolanda@omniscience.co.mz"
    Then I should see the error screen "Não foi possível carregar os dados."
    And I should see the text "Detalhe técnico:"
    When the backend recovers
    And I click the button "Tentar novamente"
    Then I should be on the "Painel" screen

  @TC-RES-002
  Scenario: Transient start-up failures are retried automatically
    Given the backend fails the first 1 requests
    When I open the application
    And I sign in with Google as "yolanda@omniscience.co.mz"
    Then I should be on the "Painel" screen

  @TC-RES-003
  Scenario: Failed saves are reported and can be retried manually
    Given the backend is healthy but rejects saves with status 503
    And I open the application
    And I sign in with Google as "valter@omniscience.co.mz"
    And I open the class "Inglês 1º Nível" on the "Presenças" tab
    And I mark "Abel Nhantumbo" as "P"
    And my changes are saved
    When I mark "Abel Nhantumbo" as "F"
    Then I should see the save error "Não foi possível guardar os dados."
    When the backend recovers
    And I click the button "Tentar novamente"
    Then I should not see the save error banner

  @TC-RES-004
  Scenario: Saves rejected as invalid ask the user to reload
    Given the backend is healthy but rejects saves with status 400
    And I open the application
    And I sign in with Google as "valter@omniscience.co.mz"
    And I open the class "Inglês 1º Nível" on the "Presenças" tab
    And I mark "Abel Nhantumbo" as "P"
    And my changes are saved
    When I mark "Abel Nhantumbo" as "F"
    Then I should see the save error "Os dados foram rejeitados pelo servidor."
    And I should see the text "Detalhe técnico:"
    And I should see the button "Recarregar"
