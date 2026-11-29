/* 兼容旧调用点（_android_build/build.sh、probe_build.sh）。
 *
 * 真正的实现在 作品/scripts/build-bank-json.js —— 只保留一份。
 * 之前这里是一份近乎相同的副本，两边各自演化过：一度只有这里补了题目 ID，
 * 又一度只有那边没合并 bank_extra。重复实现必然漂移，所以改成纯转发。
 */
require("./作品/scripts/build-bank-json.js");
