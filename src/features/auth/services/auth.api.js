import axios from "axios"


const api = axios.create({
    baseURL: "/",
    withCredentials: true
})

function toError(err) {
    const data = err?.response?.data
    const message =
        (data && typeof data === "object" && data.message) ||
        (typeof data === "string" && data) ||
        err?.message ||
        "Request failed."
    return new Error(message)
}

export async function register({ username, email, password }) {

    try {
        const response = await api.post('/api/auth/register', {
            username, email, password
        })

        return response.data

    } catch (err) {
        throw toError(err)
    }

}

export async function login({ email, password }) {

    try {

        const response = await api.post("/api/auth/login", {
            email, password
        })

        return response.data

    } catch (err) {
        throw toError(err)
    }

}

export async function logout() {
    try {

        const response = await api.get("/api/auth/logout")

        return response.data

    } catch (err) {
        throw toError(err)
    }
}

export async function getMe() {

    try {

        const response = await api.get("/api/auth/get-me")

        return response.data

    } catch (err) {
        throw toError(err)
    }

}