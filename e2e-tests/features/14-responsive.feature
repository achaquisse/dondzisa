@responsive
Feature: Mobile layout
  As a staff member using a phone
  I want the application to adapt to small screens
  So that I can work from anywhere

  Background:
    Given I use a mobile device

  @TC-MOB-001
  Scenario: Login page fits a phone screen
    Given I am on the login page
    Then the page should not scroll horizontally
    When I sign in with Google as "yolanda@omniscience.co.mz"
    Then I should be on the "Painel" screen

  @TC-MOB-002
  Scenario: Module menu is available on mobile
    Given I am signed in as "secretária"
    Then the sidebar menu should contain exactly:
      | Estudantes   |
      | Mensalidades |
      | Turmas       |
      | Despesas     |
      | Relatórios   |
      | Definições   |
    When I click "Estudantes" in the sidebar
    Then I should be on the URL "/students"
    And the page should not scroll horizontally

  @TC-MOB-003
  Scenario Outline: The lists of "<screen>" fit a phone screen
    Given I am signed in as "gestor"
    And I am on the "<screen>" screen
    Then its lists should fit the screen
    And the page should not scroll horizontally

    Examples:
      | screen       |
      | Estudantes   |
      | Mensalidades |
      | Turmas       |
      | Relatórios   |
      | Definições   |

  @TC-MOB-004
  Scenario: The user is invited to install the application after signing in
    Given the browser can install the application
    And I am on the login page
    When I sign in with Google as "yolanda@omniscience.co.mz"
    Then I should be on the "Painel" screen
    And I should be invited to install the application
    When I click the button "Agora não"
    And I open the URL "/dashboard"
    Then I should not be invited to install the application
    When I open "Instalar aplicação" from the user menu
    Then the browser should ask to install the application
