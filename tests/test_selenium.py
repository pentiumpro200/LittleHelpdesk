import time
import pytest
from selenium import webdriver
from selenium.webdriver.common.by import By
from selenium.webdriver.support.ui import WebDriverWait
from selenium.webdriver.support import expected_conditions as EC

BASE_URL = "http://localhost:3000"


def wait_for_element(driver, by, value, timeout=15):
    return WebDriverWait(driver, timeout).until(
        EC.presence_of_element_located((by, value))
    )


def wait_for_clickable(driver, by, value, timeout=15):
    return WebDriverWait(driver, timeout).until(
        EC.element_to_be_clickable((by, value))
    )


def wait_for_text(driver, by, value, text, timeout=15):
    return WebDriverWait(driver, timeout).until(
        EC.text_to_be_present_in_element((by, value), text)
    )


class TestLoginPage:

    def test_login_page_loads(self, driver):
        driver.get(f"{BASE_URL}/login")

        heading = wait_for_element(driver, By.TAG_NAME, "h5")
        assert heading.text == "MSP Helpdesk"

        subtitle = driver.find_element(
            By.XPATH, "//p[contains(text(), 'Система заявок')]"
        )
        assert subtitle is not None

        username_input = driver.find_element(By.XPATH, "//input[@type='text']")
        password_input = driver.find_element(By.XPATH, "//input[@type='password']")
        submit_button = driver.find_element(By.XPATH, "//button[@type='submit']")

        assert username_input.is_displayed()
        assert password_input.is_displayed()
        assert submit_button.is_displayed()
        assert submit_button.text.upper() == "ВОЙТИ"

        demo_hint = driver.find_element(
            By.XPATH, "//*[contains(text(), 'Демо:')]"
        )
        assert demo_hint.is_displayed()

    def test_login_empty_fields_shows_error(self, driver):
        driver.get(f"{BASE_URL}/login")

        submit_button = driver.find_element(By.XPATH, "//button[@type='submit']")
        submit_button.click()

        assert "/login" in driver.current_url

    def test_login_invalid_credentials(self, driver):
        driver.get(f"{BASE_URL}/login")

        username_input = driver.find_element(By.XPATH, "//input[@type='text']")
        password_input = driver.find_element(By.XPATH, "//input[@type='password']")
        submit_button = driver.find_element(By.XPATH, "//button[@type='submit']")

        username_input.send_keys("wrong_user")
        password_input.send_keys("wrong_password")
        submit_button.click()

        error_alert = wait_for_element(
            driver, By.XPATH, "//*[contains(@class, 'MuiAlert-message')]"
        )
        assert "Неверный логин или пароль" in error_alert.text

        assert "/login" in driver.current_url


class TestLoginAndDashboard:

    def test_login_as_admin_redirects_to_dashboard(self, driver):
        driver.get(f"{BASE_URL}/login")

        driver.find_element(By.XPATH, "//input[@type='text']").send_keys("admin")
        driver.find_element(By.XPATH, "//input[@type='password']").send_keys("Admin123!")
        driver.find_element(By.XPATH, "//button[@type='submit']").click()

        wait_for_text(driver, By.TAG_NAME, "h5", "Панель управления")

        assert "/dashboard" in driver.current_url

        app_bar_title = driver.find_element(
            By.XPATH, "//*[contains(@class, 'MuiToolbar-root')]//h6"
        )
        assert app_bar_title.text == "MSP Helpdesk"

    def test_dashboard_shows_stats_cards(self, driver):
        driver.get(f"{BASE_URL}/login")
        driver.find_element(By.XPATH, "//input[@type='text']").send_keys("admin")
        driver.find_element(By.XPATH, "//input[@type='password']").send_keys("Admin123!")
        driver.find_element(By.XPATH, "//button[@type='submit']").click()

        wait_for_text(driver, By.TAG_NAME, "h5", "Панель управления")

        total_card = wait_for_element(
            driver, By.XPATH, "//*[contains(text(), 'Всего заявок')]"
        )
        assert total_card.is_displayed()

    def test_login_as_employee(self, driver):
        driver.get(f"{BASE_URL}/login")
        driver.find_element(By.XPATH, "//input[@type='text']").send_keys("ivanov")
        driver.find_element(By.XPATH, "//input[@type='password']").send_keys("Emp123!")
        driver.find_element(By.XPATH, "//button[@type='submit']").click()

        wait_for_text(driver, By.TAG_NAME, "h5", "Панель управления")
        assert "/dashboard" in driver.current_url

    def test_login_as_company(self, driver):
        driver.get(f"{BASE_URL}/login")
        driver.find_element(By.XPATH, "//input[@type='text']").send_keys("alfa")
        driver.find_element(By.XPATH, "//input[@type='password']").send_keys("Comp123!")
        driver.find_element(By.XPATH, "//button[@type='submit']").click()

        wait_for_text(driver, By.TAG_NAME, "h5", "Панель управления")
        assert "/dashboard" in driver.current_url


class TestNavigation:

    @pytest.fixture(autouse=True)
    def setup(self, driver):
        driver.get(f"{BASE_URL}/login")
        driver.find_element(By.XPATH, "//input[@type='text']").send_keys("admin")
        driver.find_element(By.XPATH, "//input[@type='password']").send_keys("Admin123!")
        driver.find_element(By.XPATH, "//button[@type='submit']").click()
        wait_for_text(driver, By.TAG_NAME, "h5", "Панель управления")

    def test_navigate_to_tickets(self, driver):
        tickets_link = wait_for_clickable(
            driver, By.XPATH, "//*[contains(text(), 'Заявки')]"
        )
        tickets_link.click()

        wait_for_text(driver, By.TAG_NAME, "h5", "Заявки")
        assert "/tickets" in driver.current_url

    def test_navigate_to_companies(self, driver):
        companies_link = wait_for_clickable(
            driver, By.XPATH, "//*[contains(text(), 'Компании')]"
        )
        companies_link.click()

        wait_for_text(driver, By.TAG_NAME, "h5", "Компании")
        assert "/companies" in driver.current_url

    def test_navigate_to_users(self, driver):
        users_link = wait_for_clickable(
            driver, By.XPATH, "//*[contains(text(), 'Пользователи')]"
        )
        users_link.click()

        wait_for_text(driver, By.TAG_NAME, "h5", "Пользователи")
        assert "/users" in driver.current_url

    def test_navigate_to_notifications(self, driver):
        notif_link = wait_for_clickable(
            driver, By.XPATH, "//*[contains(text(), 'Уведомления')]"
        )
        notif_link.click()

        wait_for_text(driver, By.TAG_NAME, "h5", "Уведомления")
        assert "/notifications" in driver.current_url

    def test_navigate_to_chat(self, driver):
        chat_link = wait_for_clickable(
            driver, By.XPATH, "//*[contains(text(), 'Чат')]"
        )
        chat_link.click()

        wait_for_element(driver, By.XPATH, "//*[contains(@class, 'MuiList-root')]")
        assert "/chat" in driver.current_url


class TestLogout:

    def test_logout_redirects_to_login(self, driver):
        driver.get(f"{BASE_URL}/login")
        driver.find_element(By.XPATH, "//input[@type='text']").send_keys("admin")
        driver.find_element(By.XPATH, "//input[@type='password']").send_keys("Admin123!")
        driver.find_element(By.XPATH, "//button[@type='submit']").click()

        wait_for_text(driver, By.TAG_NAME, "h5", "Панель управления")

        menu_button = wait_for_clickable(
            driver, By.XPATH, "(//header//button[contains(@class, 'MuiIconButton-root')])[2]"
        )
        menu_button.click()

        logout_item = wait_for_clickable(
            driver, By.XPATH, "//li[contains(., 'Выйти')]"
        )
        logout_item.click()

        wait_for_text(driver, By.TAG_NAME, "h5", "MSP Helpdesk")
        assert "/login" in driver.current_url


class TestUnauthenticatedRedirect:

    @pytest.mark.parametrize("path", [
        "/dashboard",
        "/tickets",
        "/companies",
        "/users",
        "/chat",
        "/notifications",
    ])
    def test_protected_route_redirects_to_login(self, driver, path):
        driver.get(f"{BASE_URL}{path}")

        wait_for_text(driver, By.TAG_NAME, "h5", "MSP Helpdesk")
        assert "/login" in driver.current_url
