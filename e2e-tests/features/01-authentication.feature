@auth
Feature: Authentication with Google
  As a staff member of a tutoring centre
  I want to sign in with my Google account
  So that only people associated with a learning centre can manage it

  Background:
    Given I am on the login page

  @smoke @TC-AUTH-001
  Scenario: Google is the only sign-in method offered
    Then I should see the button "Continuar com Google"
    And I should not see any email or password field
    And I should not see the text "Registar o meu centro"
    And I should not see the text "Esqueceu-se?"

  @smoke @TC-AUTH-002
  Scenario: Manager signs in with Google and lands on the first associated centre dashboard
    When I sign in with the Google account "americo@omniscience.co.mz"
    Then I should be on the "Painel" screen
    And I should see the notification "Bem-vindo, Américo"
    And the active centre should be "Matola · Patrice Lumumba"
    And the sidebar should show the signed-in user "Américo Chaquisse" with role "Gestor principal"
    And the user menu should show the centre initials "MA"

  @TC-AUTH-003
  Scenario Outline: Associated staff members sign in with Google (<email>)
    When I sign in with the Google account "<email>"
    Then I should be on the "Painel" screen
    And I should see the notification "Bem-vindo, <first>"
    And the sidebar should show the signed-in user "<name>" with role "<role>"

    Examples:
      | email                     | first   | name            | role       |
      | yolanda@omniscience.co.mz | Yolanda | Yolanda Mabunda | Secretaria |
      | valter@omniscience.co.mz  | Valter  | Valter Xirinda  | Professor  |
      | celeste@omniscience.co.mz | Celeste | Celeste Muianga | Secretaria |

  @TC-AUTH-004
  Scenario: User associated with a single centre is redirected to that centre
    When I sign in with the Google account "laura@sabermais.co.mz"
    Then I should be on the "Painel" screen
    And the active centre should be "Beira · Ponta-Gêa"
    And the URL should contain "tenant=2"

  @smoke @TC-AUTH-005
  Scenario Outline: Account without an associated learning centre is informed (<case>)
    When I sign in with the Google account "<email>"
    Then I should be on the URL "/no-access"
    And I should see the heading "Conta sem centro associado"
    And I should see the text "A conta <email> não está associada a nenhum centro de explicação."
    When I open the URL "/dashboard"
    Then I should stay on the login page

    Examples:
      | case              | email                   |
      | unknown account   | ana.macamo@gmail.com    |
      | suspended account | pedro@omniscience.co.mz |

  @TC-AUTH-006
  Scenario: User without a centre can switch to an associated Google account
    Given I signed in with the Google account "ana.macamo@gmail.com"
    When I choose to use another Google account
    And I pick the Google account "yolanda@omniscience.co.mz"
    Then I should be on the "Painel" screen
    And I should see the notification "Bem-vindo, Yolanda"

  @TC-AUTH-007
  Scenario: User without a centre can go back to the login page
    Given I signed in with the Google account "ana.macamo@gmail.com"
    When I click the button "Voltar ao início de sessão"
    Then I should stay on the login page

  @TC-AUTH-008
  Scenario: The no-access page cannot be opened without signing in
    When I open the URL "/no-access"
    Then I should stay on the login page

  @smoke @TC-AUTH-009
  Scenario: The last selected centre is restored on the next sign-in
    Given I signed in with the Google account "celeste@omniscience.co.mz"
    And the active centre should be "Matola · Patrice Lumumba"
    When I switch to the centre "Maputo · Malhangalene"
    And I sign out as "Celeste Muianga"
    And I sign in with the Google account "celeste@omniscience.co.mz"
    Then I should be on the "Painel" screen
    And the active centre should be "Maputo · Malhangalene"
    And the user menu should show the centre initials "MP"
    And the URL should contain "tenant=1"

  @TC-AUTH-015
  Scenario: The last selected centre is restored in a browser that does not remember it
    Given I signed in with the Google account "celeste@omniscience.co.mz"
    When I switch to the centre "Maputo · Malhangalene"
    And I sign out as "Celeste Muianga"
    And this browser forgets the last selected centre
    And I sign in with the Google account "celeste@omniscience.co.mz"
    Then the active centre should be "Maputo · Malhangalene"

  @TC-AUTH-010
  Scenario: The last selected centre is remembered for each account separately
    Given I signed in with the Google account "americo@omniscience.co.mz"
    When I switch to the centre "Maputo · Malhangalene"
    And I sign out as "Américo Chaquisse"
    And I sign in with the Google account "valter@omniscience.co.mz"
    Then the active centre should be "Matola · Patrice Lumumba"

  @TC-AUTH-012
  Scenario: Users with a single centre cannot switch centre
    When I sign in with the Google account "laura@sabermais.co.mz"
    And I open the user menu
    Then I should not be offered to switch centre

  @TC-AUTH-011
  Scenario: Cancelling the Google account picker keeps me on the login page
    When I choose to continue with Google
    And I cancel the Google account picker
    Then I should stay on the login page
    And I should not see the Google account picker

  @smoke @TC-AUTH-012
  Scenario: Signing out ends the session and protects private screens
    Given I am signed in as "secretária"
    When I sign out
    Then I should stay on the login page
    And I should see the notification "Sessão terminada com segurança"
    When I open the URL "/students"
    Then I should stay on the login page

  @TC-AUTH-013
  Scenario: Session survives a page reload
    Given I am signed in as "secretária"
    When I reload the page
    Then I should be on the "Painel" screen
    And the sidebar should show the signed-in user "Yolanda Mabunda" with role "Secretaria"

  @TC-AUTH-014
  Scenario Outline: Anonymous visitors are redirected to the login page (<path>)
    When I open the URL "<path>"
    Then I should stay on the login page

    Examples:
      | path             |
      | /dashboard       |
      | /students/s2     |
      | /payments        |
      | /settings/roles  |
      | /signup          |
      | /forgot-password |
      | /verify          |
      | /onboarding      |
